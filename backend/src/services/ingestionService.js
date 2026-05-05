// backend/src/services/ingestionService.js
import { fetchAllOffers } from './welovedevsClient.js';
import { embed } from './embeddingClient.js';
import { normalizeOffer, buildEmbeddingText } from './normalize.js';
import * as offerRepo from '../repositories/offerRepository.js';

/**
 * Lance une ingestion complète des offres WeLoveDevs.
 *
 * Flux :
 *  1. Récupère les `external_id` déjà en base (évite recompute embedding inutile)
 *  2. Pour chaque offre WeLoveDevs (paginée + rate-limitée à 1 req/sec) :
 *     a. Normalisation
 *     b. Calcul de l'embedding (uniquement pour les NOUVELLES offres)
 *     c. Upsert en BDD
 *  3. Renvoie un résumé chiffré
 *
 * @param {object} [options]
 * @param {boolean} [options.withEmbedding=true] - Si false, n'appelle pas le service Python (offres insérées avec embedding=null)
 * @param {number} [options.maxPages] - Limite le nombre de pages à parcourir (utile pour smoke test)
 * @returns {Promise<{ total: number, inserted: number, updated: number, skipped: number, errors: number, durationMs: number }>}
 */
export async function runIngestion({ withEmbedding = true, maxPages } = {}) {
  const startedAt = Date.now();
  const stats = { total: 0, inserted: 0, updated: 0, skipped: 0, errors: 0 };

  const knownIds = await offerRepo.getKnownExternalIds('welovedevs');

  for await (const raw of fetchAllOffers({ maxPages })) {
    stats.total += 1;

    const normalized = normalizeOffer(raw);
    if (!normalized) {
      stats.skipped += 1;
      continue;
    }

    const isKnown = knownIds.has(normalized.external_id);

    try {
      let embedding = null;
      // On ne calcule l'embedding que pour les nouvelles offres (économie compute)
      if (withEmbedding && !isKnown) {
        try {
          embedding = await embed(buildEmbeddingText(normalized, raw));
        } catch (err) {
          // Échec d'embedding non bloquant : on insère quand même l'offre,
          // l'embedding pourra être recalculé plus tard.
          console.error(`[ingestion] embedding échoué pour ${normalized.external_id}: ${err.message}`);
        }
      }

      await offerRepo.upsertOffer(normalized, embedding);

      if (isKnown) {
        stats.updated += 1;
      } else {
        stats.inserted += 1;
        knownIds.add(normalized.external_id);
      }
    } catch (err) {
      stats.errors += 1;
      console.error(`[ingestion] échec offre ${normalized.external_id}: ${err.message}`);
      // On continue avec les offres suivantes ; une erreur isolée ne casse pas tout
    }
  }

  return { ...stats, durationMs: Date.now() - startedAt };
}