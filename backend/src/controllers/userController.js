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
        return res.status(200).json({
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                bio: user.bio,
                role: user.role,
                skills: user.skills.map((s) => s.skill.name),
                created_at: user.created_at,
            },
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}

/*
 * PUT /api/users/profile
 * Met à jour le profil et recalcule l'embedding.
 */
export async function updateProfile(req, res) {
    try {
        const userId = req.user.id;
        const updateData = req.body;

        // Appel au service pour la logique métier
        const updatedUser = await userService.updateFullProfile(userId, updateData);

        return res.status(200).json({
            message: 'Profil mis à jour avec succès',
            user: {
                id: updatedUser.id,
                firstName: updatedUser.firstName,
                lastName: updatedUser.lastName,
                bio: updatedUser.bio,
                skills: updatedUser.skills.map((s) => s.skill.name),
            },
        });
    } catch (err) {
        const status = err.statusCode ?? 500;
        return res.status(status).json({ error: err.message });
    }
}
