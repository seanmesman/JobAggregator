// backend/src/middlewares/rateLimiter.js
import rateLimit from 'express-rate-limit';

/**
 * Limite les tentatives de login : 10 requêtes par IP sur 15 minutes.
 * Répond HTTP 429 avec un header Retry-After si la limite est dépassée.
 * Appliqué uniquement sur POST /api/auth/login.
 */
export const loginLimiter = rateLimit({
  windowMs:       15 * 60 * 1000, // 15 minutes
  max:            10,
  standardHeaders: true,          // Retry-After dans les headers
  legacyHeaders:  false,
  message: {
    error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
  },
  // keyGenerator par défaut = IP source (req.ip)
  // Si derrière un proxy/nginx : activer trust proxy dans app.js
  skipSuccessfulRequests: false,
});
