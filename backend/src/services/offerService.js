import * as offerRepo from '../repositories/offerRepository.js';
import { prisma } from '../db/index.js';

const DEFAULT_PAGE_SIZE = 50;

export async function listOffers(userId, query) {
  const page = query.page ?? 1;
  const offset = (page - 1) * DEFAULT_PAGE_SIZE;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { profile_embedding: true },
  });

  const hasEmbedding = Array.isArray(user?.profile_embedding) && user.profile_embedding.length > 0;

  const offers = hasEmbedding
    ? await offerRepo.getOffersByScore(user.profile_embedding, offset, DEFAULT_PAGE_SIZE)
    : await offerRepo.getOffersByDate(offset, DEFAULT_PAGE_SIZE);

  const totalCount = await offerRepo.countActiveOffers();

  return {
    data: offers,
    page,
    totalCount,
  };
}

export async function getOfferById(userId, offerId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { profile_embedding: true },
  });

  const hasEmbedding = Array.isArray(user?.profile_embedding) && user.profile_embedding.length > 0;

  return hasEmbedding
    ? await offerRepo.findOfferByIdWithScore(offerId, user.profile_embedding)
    : await offerRepo.findOfferById(offerId);
}
