import logger from '../logger.js';
import * as userService from '../services/userService.js';

/**
 * GET /api/users
 * Récupère le profil de l'utilisateur connecté.
 */
export async function getProfile(req, res) {
    try {
        // req.user est injecté par le middleware requireAuth
        const userId = req.user.id;
        const user = await userService.getProfile(userId);

        return res.status(200).json({
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            bio: user.bio,
            city: user.city,
            languages: user.languages.map((l) => l.language.name),
            role: user.role,
            skills: user.skills.map((s) => s.skill.name),
            created_at: user.created_at,
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

/**
 * PUT /api/users
 * Met à jour le profil et recalcule l'embedding.
 */
export async function updateProfile(req, res) {
    try {
        const userId = req.user.id;
        const updateData = req.body;

        // Appel au service pour la logique métier
        const updatedUser = await userService.updateFullProfile(userId, updateData);
        logger.info({ userId, action: 'update_profile' }, 'Profil mis à jour');

        return res.status(200).json({
            id: updatedUser.id,
            firstName: updatedUser.firstName,
            lastName: updatedUser.lastName,
            bio: updatedUser.bio,
            city: updatedUser.city,
            languages: updatedUser.languages.map((l) => l.language.name),
            skills: updatedUser.skills.map((s) => s.skill.name),
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}
