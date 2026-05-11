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
 * @param {object} data - { firstName, lastName, bio, city, languages, skills }
 * @returns {Promise<object>} - Le profil mis à jour
 */
export async function updateFullProfile(userId, data) {
    // Normalisation des langues (on sait que c'est un tableau grâce à la validation Zod)
    if (Array.isArray(data.languages)) {
        data.languages = data.languages.map((l) => l.split('(')[0].trim()).filter(Boolean);
    }

    // 1. Mise à jour des données en base (Nom, Bio, Skills, Languages)
    await userRepo.updateProfile(userId, data);
    // 2. Récupération des données fraîches pour l'embedding
    const updatedUser = await userRepo.findByIdWithSkills(userId);

    // 3. Préparation du texte pour l'IA
    const bio = (updatedUser.bio ?? '').trim();
    const skillsList = updatedUser.skills.map((s) => s.skill.name).join(', ');

    // Si le profil est vide (pas de bio et pas de skills), on ne calcule pas d'embedding
    // et on efface l'existant pour repasser en mode "By Date"
    if (!bio && !skillsList) {
        await userRepo.updateProfileEmbedding(userId, null);
        console.log(`[UserService] Embedding supprimé pour l'utilisateur ${userId} (profil vide)`);
        return updatedUser;
    }

    const textToEmbed = `Bio: ${bio}. Compétences: ${skillsList}`;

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
