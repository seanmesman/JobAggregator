import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { updateProfileSchema } from '../schemas/user.schemas.js';

const router = Router();

/**
 * Toutes les routes ici nécessitent d'être authentifié.
 * On applique requireAuth au niveau du router ou de chaque route.
 */

// GET /api/users/profile
// Récupère le profil de l'utilisateur connecté
router.get('/profile', 
  requireAuth, 
  userController.getProfile
);

// PUT /api/users/profile
// Met à jour les infos et l'embedding
// Validation Zod -> Auth -> Controller
router.put('/profile', 
  requireAuth, 
  validate(updateProfileSchema), 
  userController.updateProfile
);

export default router;
