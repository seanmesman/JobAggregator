import { parse } from 'csv-parse/sync';
import * as offerRepo from '../repositories/offerRepository.js';
import { normalizeCSVOffer } from '../services/normalize.js';
import { processSingleOffer } from '../services/ingestionService.js';

/**
 * POST /api/admin/offers/import-csv
 * Importe des offres depuis le CSV fourni par la source `offres.csv`.
 */
export async function importOffersCSV(req, res) {
    if (!req.file) {
        return res.status(400).json({ error: 'Aucun fichier CSV fourni' });
    }

    try {
        const fileContent = req.file.buffer.toString();
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
            delimiter: ';',
        });

        console.log(`[ADMIN] Début de l'import CSV : ${records.length} lignes trouvées`);

        const source = 'csv-offres';
        const knownIds = await offerRepo.getKnownExternalIds(source);

        let inserted = 0;
        let updated = 0;
        let errors = 0;

        for (const row of records) {
            const normalized = normalizeCSVOffer(row);
            if (!normalized) continue;

            // processSingleOffer gère déjà l'upsert et l'IA (embedding)
            const result = await processSingleOffer(row, knownIds, true, normalizeCSVOffer);

            if (result === 'inserted') inserted++;
            else if (result === 'updated') updated++;
            else if (result === 'error') errors++;
        }

        console.log(`[ADMIN] Import terminé — insérés: ${inserted}, mis à jour: ${updated}, erreurs: ${errors}`);

        return res.status(200).json({
            message: 'Import CSV terminé',
            inserted,
            updated,
            errors,
        });
    } catch (err) {
        console.error('[ADMIN] Erreur critique import CSV:', err);
        return res.status(500).json({ error: 'Erreur lors du traitement du fichier CSV' });
    }
}
