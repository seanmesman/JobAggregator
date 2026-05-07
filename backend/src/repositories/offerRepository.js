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
    offer.external_id, offer.title, offer.company, offer.location,
    offer.contract_type, offer.description, offer.salary_min, offer.salary_max,
    offer.published_at, offer.source, vectorLiteral, offer.is_active,
  );
}

export async function getKnownExternalIds(source) {
  const rows = await prisma.offer.findMany({
    where:  { source },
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

export async function findOffers({
  contractType, location, salaryMin, salaryMax,
  source, isActive = true, search,
  page = 1, limit = 20,
  sortBy = 'published_at', sortOrder = 'desc',
} = {}) {
  const allowedSort = ['published_at', 'salary_max', 'created_at'];

  const where = {
    is_active: isActive,
    ...(contractType && { contract_type: contractType }),
    ...(source       && { source }),
    ...(location     && { location: { contains: location, mode: 'insensitive' } }),
    ...(salaryMin    && { salary_max: { gte: salaryMin } }),
    ...(salaryMax    && { salary_min: { lte: salaryMax } }),
    ...(search       && {
      OR: [
        { title:   { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const orderField = allowedSort.includes(sortBy) ? sortBy : 'published_at';

  const [data, total] = await Promise.all([
    prisma.offer.findMany({
      where,
      orderBy: { [orderField]: sortOrder === 'asc' ? 'asc' : 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, external_id: true, title: true, company: true,
        location: true, contract_type: true, salary_min: true,
        salary_max: true, published_at: true, source: true, is_active: true,
      },
    }),
    prisma.offer.count({ where }),
  ]);

  return { data, total, page, totalPages: Math.ceil(total / limit) };
}

export async function getFilterOptions() {
  const [contractTypes, locations, sources] = await Promise.all([
    prisma.offer.findMany({
      where: { is_active: true, contract_type: { not: null } },
      select: { contract_type: true },
      distinct: ['contract_type'],
      orderBy: { contract_type: 'asc' },
    }),
    prisma.offer.findMany({
      where: { is_active: true, location: { not: null } },
      select: { location: true },
      distinct: ['location'],
      orderBy: { location: 'asc' },
    }),
    prisma.offer.findMany({
      where: { is_active: true, source: { not: null } },
      select: { source: true },
      distinct: ['source'],
      orderBy: { source: 'asc' },
    }),
  ]);

  return {
    contractTypes: contractTypes.map((r) => r.contract_type),
    locations:     locations.map((r) => r.location),
    sources:       sources.map((r) => r.source),
  };
}

export async function findSimilarOffers(embedding, limit = 10, excludeId = null) {
  const excludeClause = excludeId ? `AND id <> ${parseInt(excludeId, 10)}` : '';

  return prisma.$queryRawUnsafe(`
    SELECT id, external_id, title, company, location, contract_type,
           salary_min, salary_max, published_at, source,
           offer_embedding <=> $1::vector AS distance
    FROM offers
    WHERE is_active = true AND offer_embedding IS NOT NULL ${excludeClause}
    ORDER BY distance ASC
    LIMIT $2
  `, `[${embedding.join(',')}]`, limit);
}

export async function getAnalyticsSummary() {
  const [total, active, users, byContract, bySource, topLocations, salary, timeline] =
    await Promise.all([
      prisma.offer.count(),
      prisma.offer.count({ where: { is_active: true } }),
      prisma.user.count(),
      prisma.offer.groupBy({
        by: ['contract_type'],
        where: { is_active: true },
        _count: { _all: true },
        orderBy: { _count: { contract_type: 'desc' } },
      }),
      prisma.offer.groupBy({
        by: ['source'],
        where: { is_active: true },
        _count: { _all: true },
        orderBy: { _count: { source: 'desc' } },
      }),
      prisma.offer.groupBy({
        by: ['location'],
        where: { is_active: true, location: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { location: 'desc' } },
        take: 10,
      }),
      prisma.offer.aggregate({
        where: { is_active: true, salary_min: { not: null } },
        _avg: { salary_min: true, salary_max: true },
        _min: { salary_min: true },
        _max: { salary_max: true },
      }),
      prisma.$queryRaw`
        SELECT DATE_TRUNC('day', created_at) AS day, COUNT(*)::int AS count
        FROM offers
        WHERE created_at >= NOW() - INTERVAL '30 days'
        GROUP BY day ORDER BY day ASC
      `,
    ]);

  return {
    totals: { total, active, inactive: total - active, users },
    byContract: byContract.map((r) => ({ label: r.contract_type ?? '—', count: r._count._all })),
    bySource: bySource.map((r) => ({ label: r.source ?? '—', count: r._count._all })),
    topLocations: topLocations.map((r) => ({ label: r.location, count: r._count._all })),
    salary: { avgMin: salary._avg.salary_min, avgMax: salary._avg.salary_max, min: salary._min.salary_min, max: salary._max.salary_max },
    timeline,
  };
}