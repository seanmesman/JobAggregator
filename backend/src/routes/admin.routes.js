import { Router } from 'express';
import multer from 'multer';
import * as adminController from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

// Configuration Multer pour garder le fichier en mémoire vive
// (plus rapide pour des fichiers CSV de taille raisonnable)
const upload = multer({ storage: multer.memoryStorage() });

/**
 * Routes réservées aux administrateurs
 */

// POST /api/admin/offers/import-csv
// Reçoit un fichier via le champ 'file'
router.post('/offers/import-csv',
    requireAuth,
    requireRole('admin'),
    upload.single('file'),
    adminController.importOffersCSV
);

export default router;
