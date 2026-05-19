import logger from '../logger.js';
import { parse } from 'csv-parse/sync';
import * as offerRepo from '../repositories/offerRepository.js';
import { normalizeCSVOffer } from '../services/normalize.js';
import { processSingleOffer } from '../services/ingestionService.js';
import * as adminService from '../services/admin.service.js';

// ─────────────────────────────────────────────────────────────────────────────
//  IMPORT CSV (existant — non modifié)
// ─────────────────────────────────────────────────────────────────────────────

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
            const result = await processSingleOffer(row, knownIds, true, normalizeCSVOffer);
            if (result === 'inserted') inserted++;
            else if (result === 'updated') updated++;
            else if (result === 'error') errors++;
        }
        console.log(`[ADMIN] Import terminé — insérés: ${inserted}, mis à jour: ${updated}, erreurs: ${errors}`);
        return res.status(200).json({ message: 'Import CSV terminé', inserted, updated, errors });
    } catch (err) {
        console.error('[ADMIN] Erreur critique import CSV:', err);
        return res.status(500).json({ error: 'Erreur lors du traitement du fichier CSV' });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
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
        const user = await adminService.changeUserRole(req.params.id, role, req.user.id);
        logger.info({ adminId: req.user.id, targetUserId: req.params.id, role, action: 'change_role' }, 'Rôle utilisateur modifié');
        return res.status(200).json({ message: 'Rôle mis à jour', user });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function deleteUser(req, res) {
    try {
        await adminService.deleteUser(req.params.id, req.user.id);
        logger.info({ adminId: req.user.id, targetUserId: req.params.id, action: 'delete_user' }, 'Utilisateur supprimé');
        return res.status(204).send();
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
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
        const offer = await adminService.toggleOfferActive(req.params.id, is_active);
        logger.info({ adminId: req.user.id, offerId: req.params.id, is_active, action: 'toggle_offer' }, 'Statut offre modifié');
        return res.status(200).json({ message: 'Offre mise à jour', offer });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

export async function deleteOffer(req, res) {
    try {
        await adminService.deleteOffer(req.params.id);
        logger.info({ adminId: req.user.id, offerId: req.params.id, action: 'delete_offer' }, 'Offre supprimée');
        return res.status(204).send();
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
//  INGESTION
// ─────────────────────────────────────────────────────────────────────────────

export async function triggerIngestion(req, res) {
    try {
        const result = await adminService.triggerIngestion();
        logger.info({ adminId: req.user.id, action: 'trigger_ingestion' }, 'Ingestion déclenchée manuellement');
        return res.status(200).json(result);
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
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