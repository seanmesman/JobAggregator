import { Router } from 'express';
import multer from 'multer';
import * as adminController from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { changeRoleSchema, toggleOfferActiveSchema } from '../schemas/admin.schemas.js';

const router = Router();

//  Multer 
const upload = multer({ storage: multer.memoryStorage() });

//  Guard global : toutes les routes /api/admin/* exigent auth + role admin ──
router.use(requireAuth, requireRole('admin'));

// Import CSV 
router.post('/offers/import-csv', upload.single('file'), adminController.importOffersCSV);

// Utilisateurs
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUser);
router.put('/users/:id/role', validate(changeRoleSchema), adminController.changeUserRole);
router.delete('/users/:id', adminController.deleteUser);

// Offres (Admin)
router.get('/offers', adminController.listOffers);
router.patch('/offers/:id/active', validate(toggleOfferActiveSchema), adminController.toggleOfferActive);
router.delete('/offers/:id', adminController.deleteOffer);

//  ingestion
router.post('/ingest', adminController.triggerIngestion);
router.get('/ingest/status', adminController.getIngestionStatus);

// Stat dashboard
router.get('/stats', adminController.getStats);


export default router;