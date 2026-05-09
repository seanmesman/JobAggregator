// backend/src/middlewares/auth.js
import jwt from 'jsonwebtoken';

/**
 * Middleware d'authentification.
 * Lit le JWT depuis le header Authorization (Bearer).
 * En cas de token valide, attache le payload décodé à req.user.
 * En cas d'échec, renvoie HTTP 401.
 */
export function requireAuth(req, res, next) {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({ error: 'Non authentifié' });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = payload; // { id, email, role }
        next();
    } catch (_err) {
        // Token expiré ou signature invalide
        return res.status(401).json({ error: 'Session invalide ou expirée' });
    }
}

/**
 * Middleware de contrôle du rôle.
 * À utiliser après requireAuth.
 *
 * @param {...string} roles - Rôles autorisés (ex: 'admin')
 */
export function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Accès interdit' });
        }
        next();
    };
}
