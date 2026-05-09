// backend/src/controllers/authController.js
import * as authService from '../services/authService.js';

/**
 * Couche Controller : gère uniquement le HTTP (req, res).
 * Délègue toute la logique métier au service.
 * Responsable de : lire req.body, écrire res, poser/supprimer le cookie JWT.
 */

// Options du cookie JWT — communes à register, login et logout
const COOKIE_OPTIONS = {
    httpOnly: true, // inaccessible au JavaScript → protection XSS
    sameSite: 'strict', // protection CSRF maximale
    secure: process.env.NODE_ENV === 'production', // HTTPS uniquement en prod
    path: '/',
};

const LOGIN_COOKIE_OPTIONS = {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 jours en ms
};

/**
 * POST /api/auth/register
 * Body : { email, password, firstName, lastName }
 */
export async function register(req, res) {
    try {
        const { email, password, firstName, lastName } = req.body;
        const { _user, token } = await authService.register(email, password, firstName, lastName);

        res.cookie('token', token, LOGIN_COOKIE_OPTIONS);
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
        const { _user, token } = await authService.login(email, password);

        res.cookie('token', token, LOGIN_COOKIE_OPTIONS);
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

/**
 * POST /api/auth/logout
 */
export async function logout(req, res) {
    res.clearCookie('token', COOKIE_OPTIONS);

    return res.status(200).json({ message: 'Déconnexion réussie' });
}

/**
 * GET /api/auth/me
 */
export async function me(req, res) {
    try {
        const user = await authService.getMe(req.user.id);

        return res.status(200).json({
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                created_at: user.created_at,
            },
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}
