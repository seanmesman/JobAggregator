import * as userRepo from '../repositories/userRepository.js';
import { embed } from './embeddingClient.js';

/**
 * Récupère le profil complet d'un utilisateur.
 * @param {number} userId
 * @returns {Promise<object>}
 */
export async function getProfile(userId) {
    const user = await userRepo.findByIdWithSkills(userId);
    if (!user) {
        const err = new Error('Utilisateur introuvable');
        err.statusCode = 404;
        throw err;
    }
    return user;
}

/**
 * Orchestre la mise à jour du profil et le recalcul de l'embedding.
 * @param {number} userId
 * @param {object} data - { name, bio, skills }
 * @returns {Promise<object>} - Le profil mis à jour
 */
export async function updateFullProfile(userId, data) {
    // 1. Mise à jour des données en base (Nom, Bio, Skills)
    await userRepo.updateProfile(userId, data);

    // 2. Récupération des données fraîches pour l'embedding
    // On a besoin du texte final (Bio + noms des Skills)
    const updatedUser = await userRepo.findByIdWithSkills(userId);

    // 3. Préparation du texte pour l'IA
    const skillsList = updatedUser.skills.map((s) => s.skill.name).join(', ');
    const textToEmbed = `Bio: ${updatedUser.bio ?? ''}. Compétences: ${skillsList}`;

    // 4. Calcul et stockage de l'embedding (Vecteur 384 dimensions)
    try {
        // Appel au microservice Python via embeddingClient
        const vector = await embed(textToEmbed);

        // Sauvegarde du vecteur via SQL brut dans le repo
        await userRepo.updateProfileEmbedding(userId, vector);

        console.log(`[UserService] Embedding mis à jour pour l'utilisateur ${userId}`);
    } catch (err) {
        // On log l'erreur mais on ne bloque pas la réponse
        // L'utilisateur a sauvé ses infos, l'embedding pourra être recalculé plus tard si besoin
        console.error(`[UserService] Échec du calcul d'embedding pour ${userId}:`, err.message);
    }

    return updatedUser;
}
