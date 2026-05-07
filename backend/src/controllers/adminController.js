import { parse } from 'csv-parse/sync';
import * as offerRepo from '../repositories/offerRepository.js';
import { embed } from '../services/embeddingClient.js';

/**
 * POST /api/admin/offers/import-csv
 * Importe des offres depuis un fichier CSV "plat".
 * Les colonnes doivent correspondre directement aux champs de la DB.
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
      trim: true
    });

    console.log(`[ADMIN] Début de l'import CSV : ${records.length} lignes trouvées`);

    const stats = { total: records.length, inserted: 0, updated: 0, skipped: 0, errors: 0 };
    const source = 'csv-admin';
    const knownIds = await offerRepo.getKnownExternalIds(source);

    for (const row of records) {
      try {
        if (!row.title || !row.external_id) {
          console.warn('[ADMIN] Ligne ignorée: titre ou external_id manquant');
          stats.skipped++;
          continue;
        }

        const isNew = !knownIds.has(row.external_id);
        
        const offerData = {
          external_id: row.external_id,
          title: row.title,
          company: row.company || null,
          location: row.location || null,
          contract_type: row.contract_type || null,
          description: row.description || null,
          salary_min: row.salary_min ? parseInt(row.salary_min, 10) : null,
          salary_max: row.salary_max ? parseInt(row.salary_max, 10) : null,
          published_at: row.published_at ? new Date(row.published_at) : new Date(),
          source: source,
          is_active: true
        };

        let embedding = null;
        if (isNew) {
          // Calcul de l'embedding pour la recherche sémantique
          const textToEmbed = `${offerData.title}\n${offerData.description || ''}`.trim();
          try {
            embedding = await embed(textToEmbed);
          } catch (err) {
            console.error(`[ADMIN] Erreur embedding pour ${offerData.external_id}:`, err.message);
          }
        }

        await offerRepo.upsertOffer(offerData, embedding);

        if (isNew) {
          stats.inserted++;
          knownIds.add(offerData.external_id);
        } else {
          stats.updated++;
        }
      } catch (err) {
        stats.errors++;
        console.error(`[ADMIN] Erreur sur une ligne CSV:`, err.message);
      }
    }

    return res.status(200).json({
      message: 'Import CSV terminé',
      stats
    });
  } catch (err) {
    console.error('[ADMIN] Erreur critique import CSV:', err);
    return res.status(500).json({ error: 'Erreur lors du traitement du fichier CSV' });
  }
}
