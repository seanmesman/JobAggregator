// backend/src/services/ingestionService.js
import { fetchAllOffers } from './WeLoveDevsClient.js';
import { embed } from './embeddingClient.js';
import { normalizeOffer, buildEmbeddingText } from './normalize.js';
import * as offerRepo from '../repositories/offerRepository.js';
import logger from '../logger.js';

/**
 * Traite une seule offre brute : normalisation, embedding (si nouveau), et upsert.
 *
 * @param {object} raw - L'offre brute issue d'une API ou d'un CSV.
 * @param {Set<string>} knownIds - Ensemble des external_id déjà connus en base.
 * @param {boolean} withEmbedding - S'il faut calculer l'embedding.
 * @param {Function} [normalizer] - Fonction de normalisation custom (default: normalizeOffer).
 * @returns {Promise<'inserted'|'updated'|'skipped'|'error'>} - Le résultat du traitement.
 */
export async function processSingleOffer(raw, knownIds, withEmbedding = true, normalizer = normalizeOffer) {
    const normalized = normalizer(raw);
    if (!normalized) return 'skipped';

    const isKnown = knownIds.has(normalized.external_id);

    try {
        let embedding = null;
        // On ne calcule l'embedding que pour les nouvelles offres
        if (withEmbedding && !isKnown) {
            try {
                embedding = await embed(buildEmbeddingText(normalized));
            } catch (err) {
                logger.error({ externalId: normalized.external_id, error: err.message }, '[ingestion] embedding échoué');
            }
        }

        await offerRepo.upsertOffer(normalized, embedding);

        if (!isKnown) {
            knownIds.add(normalized.external_id);
            return 'inserted';
        }
        return 'updated';
    } catch (err) {
        logger.error({ externalId: normalized.external_id, error: err.message }, '[ingestion] échec offre');
        return 'error';
    }
}

/**
 * Lance une ingestion complète des offres WeLoveDevs.
 */
export async function runIngestion({ withEmbedding = true, maxPages } = {}) {
    const startedAt = Date.now();
    const stats = { total: 0, inserted: 0, updated: 0, skipped: 0, errors: 0 };

    const knownIds = await offerRepo.getKnownExternalIds('welovedevs');

    for await (const raw of fetchAllOffers({ maxPages })) {
        stats.total += 1;

        const result = await processSingleOffer(raw, knownIds, withEmbedding);

        if (result === 'inserted') stats.inserted += 1;
        else if (result === 'updated') stats.updated += 1;
        else if (result === 'skipped') stats.skipped += 1;
        else if (result === 'error') stats.errors += 1;
    }

    const durationMs = Date.now() - startedAt;
    logger.info({ ...stats, durationMs, action: 'ingestion_complete' }, 'Ingestion terminée');

    return { ...stats, durationMs };
}
