import * as offerRepo from '../repositories/offerRepository.js';
import { prisma } from '../db/index.js';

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
    const hasEmbedding = Array.isArray(profileEmbedding) && profileEmbedding.length > 0;

    // Si l'utilisateur a un profil, on trie par score (IA) directement en base de données
    const offers = hasEmbedding
        ? await offerRepo.getOffersByScore(profileEmbedding, userId, offset, limit, query)
        : await offerRepo.getOffersByDate(userId, offset, limit, query);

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
    const hasEmbedding = Array.isArray(profileEmbedding) && profileEmbedding.length > 0;

    return hasEmbedding ? await offerRepo.findOfferByIdWithScore(offerId, profileEmbedding) : await offerRepo.findOfferById(offerId);
}

export async function getSavedOffers(userId) {
    return offferRepo.getSavedOffersForUser(userId);
}

export async function saveOffer(userId, offerId) {
    // Vérifier que l'offre existe
    const offer = await offerRepo.findOfferById(offerId);
    if (!offer) {
        throw new Error('Offer not found');
    }

    // Vérifier si l'offre est déjà sauvegardée
    const alreadySaved = await offerRepo.isSavedOffer(userId, offerId);
    if (alreadySaved) {
        throw new Error('Offer already saved');
    }

    return offerRepo.saveOfferForUser(userId, offerId);
}

export async function unsaveOffer(userId, offerId) {
    const deletedCount = await offerRepo.unsaveOfferForUser(userId, offerId);
    if (!deletedCount) {
        throw new Error('Saved offer not found');
    }
    return deletedCount;
}
