// backend/src/repositories/offerRepository.js
import { prisma } from '../db/index.js';

export async function upsertOffer(offer, embedding) {
    const vectorLiteral = embedding ? `[${embedding.join(',')}]` : null;

    await prisma.$executeRawUnsafe(
        `INSERT INTO offers (
      external_id, title, company, location, contract_type,
      description, salary_min, salary_max, published_at,
      source, offer_embedding, is_active
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::vector,$12)
    ON CONFLICT (external_id) DO UPDATE SET
      title           = EXCLUDED.title,
      company         = EXCLUDED.company,
      location        = EXCLUDED.location,
      contract_type   = EXCLUDED.contract_type,
      description     = EXCLUDED.description,
      salary_min      = EXCLUDED.salary_min,
      salary_max      = EXCLUDED.salary_max,
      published_at    = EXCLUDED.published_at,
      is_active       = EXCLUDED.is_active,
      offer_embedding = COALESCE(EXCLUDED.offer_embedding, offers.offer_embedding)`,
        offer.external_id,
        offer.title,
        offer.company,
        offer.location,
        offer.contract_type,
        offer.description,
        offer.salary_min,
        offer.salary_max,
        offer.published_at,
        offer.source,
        vectorLiteral,
        offer.is_active,
    );
}

export async function getKnownExternalIds(source) {
    const rows = await prisma.offer.findMany({
        where: { source },
        select: { external_id: true },
    });
    return new Set(rows.map((r) => r.external_id));
}

export async function getOffersByScore(profileEmbedding, offset, limit = 50) {
    const vectorStr = `[${profileEmbedding.join(',')}]`;

    return prisma.$queryRaw`
    SELECT
      id,
      title,
      company,
      location,
      contract_type,
      salary_max,
      published_at,
      source_url,
      (1 - (offer_embedding <=> ${vectorStr}::vector)) AS score
    FROM offers
    WHERE is_active = true
      AND offer_embedding IS NOT NULL
    ORDER BY score DESC
    LIMIT ${limit} OFFSET ${offset};
  `;
}

export async function getOffersByDate(offset, limit = 50) {
    return prisma.$queryRaw`
    SELECT
      id,
      title,
      company,
      location,
      contract_type,
      salary_max,
      published_at,
      source_url
    FROM offers
    WHERE is_active = true
    ORDER BY published_at DESC
    LIMIT ${limit} OFFSET ${offset};
  `;
}

export async function countActiveOffers() {
    const result = await prisma.$queryRaw`
    SELECT COUNT(*) AS total FROM offers WHERE is_active = true;
  `;
    return Number(result[0].total);
}

export async function findOfferByIdWithScore(offerId, profileEmbedding) {
    const vectorStr = `[${profileEmbedding.join(',')}]`;

    const result = await prisma.$queryRaw`
    SELECT
      id,
      title,
      company,
      location,
      contract_type,
      salary_min,
      salary_max,
      description,
      published_at,
      last_seen_at,
      source_url,
      source,
      (1 - (offer_embedding <=> ${vectorStr}::vector)) AS score
    FROM offers
    WHERE id = ${offerId}
      AND is_active = true;
  `;

    return result[0] ?? null;
}

export async function findOfferById(offerId) {
    return prisma.offer.findFirst({
        where: { id: offerId, is_active: true },
    });
}
