// backend/src/controllers/adminController.js
import { parse } from 'csv-parse/sync';
import * as offerRepo from '../repositories/offerRepository.js';
import { normalizeCSVOffer } from '../services/normalize.js';
import { processSingleOffer } from '../services/ingestionService.js';
import * as adminService from '../services/adminService.js';
import * as auditService from '../services/auditService.js';

// Helper interne : extrait les infos d'audit depuis la requête
function getActor(req) {
    return {
        id: req.user.id,
        ip: req.ip,
    };
}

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

//  USERS
// ─────────────────────────────────────────────────────────────────────────────

export async function listUsers(req, res) {
    try {
        const { page, limit, search, role } = req.query;
        const result = await adminService.listUsers({ page, limit, search, role });
        return res.status(200).json(result);
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function getUser(req, res) {
    try {
        const user = await adminService.getUserById(req.params.id);
        return res.status(200).json({ user });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function changeUserRole(req, res) {
    try {
        const { role } = req.body;
        const user = await adminService.changeUserRole(req.params.id, role, getActor(req));
        return res.status(200).json({ message: 'Rôle mis à jour', user });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function deleteUser(req, res) {
    try {
        await adminService.deleteUser(req.params.id, getActor(req));
        return res.status(204).send();
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

//  OFFERS
// ─────────────────────────────────────────────────────────────────────────────

export async function listOffers(req, res) {
    try {
        const { page, limit, search, isActive } = req.query;
        const result = await adminService.listOffers({ page, limit, search, isActive });
        return res.status(200).json(result);
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function toggleOfferActive(req, res) {
    try {
        const { is_active } = req.body;
        const offer = await adminService.toggleOfferActive(req.params.id, is_active, getActor(req));
        return res.status(200).json({ message: 'Offre mise à jour', offer });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function deleteOffer(req, res) {
    try {
        await adminService.deleteOffer(req.params.id, getActor(req));
        return res.status(204).send();
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

//  INGESTION
// ─────────────────────────────────────────────────────────────────────────────

export async function triggerIngestion(req, res) {
    try {
        const result = await adminService.triggerIngestion(getActor(req));
        return res.status(202).json(result);
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function getIngestionStatus(req, res) {
    try {
        const status = adminService.getIngestionStatus();
        return res.status(200).json(status);
    } catch (err) {
        const code = err.statusCode ?? 500;
        return res.status(code).json({ error: err.message });
    }
}

//  STATS
// ─────────────────────────────────────────────────────────────────────────────

export async function getStats(req, res) {
    try {
        const stats = await adminService.getStats();
        return res.status(200).json(stats);
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

//  AUDIT LOGS
// ─────────────────────────────────────────────────────────────────────────────

export async function listAuditLogs(req, res) {
    try {
        const { page, limit, action, userId, targetType } = req.query;
        const result = await auditService.listLogs({ page, limit, action, userId, targetType });
        return res.status(200).json(result);
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}