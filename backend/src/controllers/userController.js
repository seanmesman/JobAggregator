import * as userService from '../services/userService.js';

/**
 * GET /api/users/profile
 * Récupère le profil de l'utilisateur connecté.
 */
export async function getProfile(req, res) {
    try {
        // req.user est injecté par le middleware requireAuth
        const userId = req.user.id;
        const user = await userService.getProfile(userId);

        // On formate la réponse pour ne pas envoyer le mot de passe
        // et simplifier la structure des skills pour le frontend
        let languages = [];
        try {
            languages = user.languages ? JSON.parse(user.languages) : [];
        } catch (e) {
            languages = user.languages ? user.languages.split(',').map(s => s.trim()) : [];
        }

        return res.status(200).json({
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            bio: user.bio,
            city: user.city,
            languages: languages,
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
 * PUT /api/users/profile
 * Met à jour le profil et recalcule l'embedding.
 */
export async function updateProfile(req, res) {
    try {
        const userId = req.user.id;
        const updateData = req.body;

        // Appel au service pour la logique métier
        const updatedUser = await userService.updateFullProfile(userId, updateData);

        let languages = [];
        try {
            languages = updatedUser.languages ? JSON.parse(updatedUser.languages) : [];
        } catch (e) {
            languages = updatedUser.languages ? updatedUser.languages.split(',').map(s => s.trim()) : [];
        }

        return res.status(200).json({
            id: updatedUser.id,
            firstName: updatedUser.firstName,
            lastName: updatedUser.lastName,
            bio: updatedUser.bio,
            city: updatedUser.city,
            languages: languages,
            skills: updatedUser.skills.map((s) => s.skill.name),
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}
