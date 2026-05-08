// backend/src/controllers/authController.js
import * as authService from '../services/authService.js';

/**
 * Couche Controller : gère uniquement le HTTP (req, res).
 * Délègue toute la logique métier au service.
 * Responsable de : lire req.body, écrire res, poser/supprimer le cookie JWT.
 */

// Options du cookie JWT — communes à register et login
const COOKIE_OPTIONS = {
    httpOnly: true, // inaccessible au JavaScript → protection XSS
    sameSite: 'strict', // pas envoyé sur requêtes cross-site → protection CSRF
    secure: process.env.NODE_ENV === 'production', // HTTPS uniquement en prod
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 jours en ms
};

/**
 * POST /api/auth/register
 * Body : { email, password }
 */
export async function register(req, res) {
    try {
        const { email, password } = req.body;
        const { user, token } = await authService.register(email, password);

        res.cookie('token', token, COOKIE_OPTIONS);

        return res.status(201).json({
            message: 'Inscription réussie',
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                created_at: user.created_at,
            },
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

/**
 * POST /api/auth/login
 * Body : { email, password }
 */
export async function login(req, res) {
    try {
        const { email, password } = req.body;
        const { user, token } = await authService.login(email, password);

        res.cookie('token', token, COOKIE_OPTIONS);

        return res.status(200).json({
            message: 'Connexion réussie',
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
            },
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

/**
 * POST /api/auth/logout
 * Supprime le cookie JWT côté client.
 * Pas besoin de corps de requête.
 */
export async function logout(req, res) {
    res.clearCookie('token', {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
    });

    return res.status(200).json({ message: 'Déconnexion réussie' });
}

/**
 * GET /api/auth/me
 * Retourne le profil de l'utilisateur connecté.
 * Protégé par le middleware requireAuth → req.user est garanti.
 */
export async function me(req, res) {
    try {
        const user = await authService.getMe(req.user.id);

        return res.status(200).json({
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                created_at: user.created_at,
            },
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}
