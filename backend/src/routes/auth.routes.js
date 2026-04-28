import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { validate } from '../middlewares/validate.js';
import { loginLimiter } from '../middlewares/rateLimiter.js';
import { requireAuth } from '../middlewares/auth.js';
import { registerSchema, loginSchema } from '../schemas/auth.schemas.js';

const router = Router();

// POST /api/auth/register
// Validation Zod → controller
router.post('/register',
  validate(registerSchema),
  authController.register
);

// POST /api/auth/login
// Rate limiter (10 req/15 min/IP) → validation Zod → controller
router.post('/login',
  loginLimiter,
  validate(loginSchema),
  authController.login
);

// POST /api/auth/logout
// Pas de validation (pas de body), pas de rate limit nécessaire
router.post('/logout',
  authController.logout
);

// GET /api/auth/me
// Protégé par JWT → retourne le profil courant
router.get('/me',
  requireAuth,
  authController.me
);

export default router;
