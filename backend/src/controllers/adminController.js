import { parse } from 'csv-parse/sync';
import * as offerRepo from '../repositories/offerRepository.js';
import { embed } from '../services/embeddingClient.js';

/**
 * POST /api/admin/offers/import-csv
 * Importe des offres depuis le CSV fourni par la source `offres.csv`.
 * Le CSV utilise `;` comme séparateur et des en-têtes en français.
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

        for (const row of records) {
            try {
                // Map français -> champs internes
                const externalId = (row.ref || '').trim() || null;
                const title = (row.intitule_poste || '').trim() || null;
                if (!externalId || !title) {
                    // on ignore les lignes sans id ou sans titre
                    continue;
                }

                const company = row.enseigne ? row.enseigne.trim() : null;
                // location : on garde la ville; si code_postal présent on le concatène
                const ville = row.ville ? row.ville.trim() : null;
                const location = ville || null;

                const contractType = row.type_contrat ? row.type_contrat.trim() : null;

                // description : concat avantages + description courte si présents
                const avantages = row.avantages_resume ? row.avantages_resume.trim() : '';
                const descCourte = row.description_courte ? row.description_courte.trim() : '';
                const description = [avantages, descCourte].filter(Boolean).join('\n') || null;

                // salaire : nettoyer et parser
                let salary = null;
                if (row.salaire_mensuel_net) {
                    // enlever espaces et remplacer virgule par point
                    const raw = String(row.salaire_mensuel_net).replace(/\s+/g, '').replace(',', '.');
                    const num = parseInt(raw, 10);
                    if (!Number.isNaN(num)) salary = num;
                }

                // date_debut -> published_at
                let publishedAt = new Date();
                if (row.date_debut) {
                    const d = new Date(row.date_debut);
                    if (!Number.isNaN(d.getTime())) {
                        publishedAt = d;
                    }
                }

                const isNew = !knownIds.has(externalId);

                const offerData = {
                    external_id: externalId,
                    title,
                    company: company || null,
                    location: location || null,
                    contract_type: contractType || null,
                    description: description || null,
                    // On place la valeur unique du salaire dans salary_max (convention pour net mensuel)
                    salary_min: null,
                    salary_max: salary,
                    skills: null, // Pas de skills sur le CSV
                    published_at: publishedAt,
                    source,
                    is_active: true,
                };

                let embedding = null;
                if (isNew) {
                    const textToEmbed = `${offerData.title}\n${offerData.description || ''}`.trim();
                    try {
                        embedding = await embed(textToEmbed);
                    } catch (err) {
                        console.error(`[ADMIN] Erreur embedding pour ${offerData.external_id}:`, err?.message || err);
                    }
                }

                await offerRepo.upsertOffer(offerData, embedding);

                if (isNew) {
                    knownIds.add(externalId);
                    inserted += 1;
                } else {
                    updated += 1;
                }
            } catch (err) {
                console.error('[ADMIN] Erreur sur une ligne CSV:', err?.message || err);
            }
        }

        console.log(`[ADMIN] Import terminé — insérés: ${inserted}, mis à jour: ${updated}`);

        return res.status(200).json({
            message: 'Import CSV terminé',
            inserted,
            updated,
        });
    } catch (err) {
        console.error('[ADMIN] Erreur critique import CSV:', err);
        return res.status(500).json({ error: 'Erreur lors du traitement du fichier CSV' });
    }
}
