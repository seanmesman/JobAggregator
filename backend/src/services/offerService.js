import * as offerRepo from '../repositories/offerRepository.js';
import { prisma } from '../db/index.js';
import logger from '../logger.js';

/**
 * Helper to safely parse vector embedding strings.
 */
function parseEmbedding(embeddingStr) {
    if (!embeddingStr) return null;
    if (typeof embeddingStr === 'string') {
        try {
            return JSON.parse(embeddingStr.trim());
        } catch (e) {
            console.error('[OfferService] Erreur parsing embedding string:', e);
            return null;
        }
    }
    if (Array.isArray(embeddingStr)) {
        return embeddingStr;
    }
    return null;
}

export async function listOffers(userId, query) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const offset = (page - 1) * limit;

    // Récupérer l'embedding du profil utilisateur
    const result = await prisma.$queryRaw`
    SELECT profile_embedding::text as profile_embedding FROM users WHERE id = ${userId}
  `;
    const user = result[0];

    const profileEmbedding = parseEmbedding(user?.profile_embedding);

    // Unified call to getOffers (handles both score and date sorting)
    const offers = await offerRepo.getOffers(offset, limit, query, profileEmbedding);

    const total = await offerRepo.countActiveOffers(query, profileEmbedding);

    return {
        offers,
        total,
    };
}

export async function getOfferById(userId, offerId) {
    const result = await prisma.$queryRaw`
    SELECT profile_embedding::text as profile_embedding FROM users WHERE id = ${userId}
  `;
    const user = result[0];

    const profileEmbedding = parseEmbedding(user?.profile_embedding);
    return await offerRepo.findOfferById(offerId, profileEmbedding);
}

export async function getSavedOffers(userId) {
    return offerRepo.getSavedOffersForUser(userId);
}

export async function saveOffer(userId, offerId) {
    // Vérifier que l'offre existe
    const offer = await offerRepo.findOfferById(offerId);
    if (!offer) {
        logger.warn({ userId, offerId, action: 'save_favorite_fail', reason: 'not_found' }, 'Tentative de sauvegarde d\'une offre inexistante');
        throw new Error('Offer not found');
    }

    // Vérifier si l'offre est déjà sauvegardée
    const alreadySaved = await offerRepo.isSavedOffer(userId, offerId);
    if (alreadySaved) {
        logger.warn({ userId, offerId, action: 'save_favorite_fail', reason: 'already_saved' }, 'Offre déjà sauvegardée');
        throw new Error('Offer already saved');
    }

    return offerRepo.saveOfferForUser(userId, offerId);
}

export async function unsaveOffer(userId, offerId) {
    const deletedCount = await offerRepo.unsaveOfferForUser(userId, offerId);
    if (!deletedCount) {
        logger.warn({ userId, offerId, action: 'unsave_favorite_fail', reason: 'not_found' }, 'Tentative de retrait d\'une offre non sauvegardée');
        throw new Error('Saved offer not found');
    }
    return deletedCount;
}
