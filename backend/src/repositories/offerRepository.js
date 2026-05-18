// backend/src/repositories/offerRepository.js
import { prisma } from '../db/index.js';

export async function upsertOffer(offer, embedding) {
    const vectorLiteral = embedding ? `[${embedding.join(',')}]` : null;

    return await prisma.$transaction(async (tx) => {
        // 1. Upsert l'offre (Raw SQL pour le type vector)
        await tx.$executeRawUnsafe(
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

        const savedOffer = await tx.offer.findUnique({
            where: { external_id: offer.external_id },
            select: { id: true },
        });

        // 2. Synchronisation des compétences
        if (offer.skills && Array.isArray(offer.skills)) {
            // Nettoyage et dédoublonage des noms de compétences
            const uniqueSkillNames = [...new Set(offer.skills.map((s) => s?.trim()).filter(Boolean))];

            const skillIds = await Promise.all(
                uniqueSkillNames.map(async (name) => {
                    const s = await tx.skill.upsert({
                        where: { name },
                        update: {},
                        create: { name },
                    });
                    return s.id;
                }),
            );

            await tx.offerSkill.deleteMany({
                where: { offer_id: savedOffer.id },
            });

            if (skillIds.length > 0) {
                await tx.offerSkill.createMany({
                    data: skillIds.map((sid) => ({
                        offer_id: savedOffer.id,
                        skill_id: sid,
                    })),
                });
            }
        }

        return savedOffer;
    });
}

export async function getKnownExternalIds(source) {
    const rows = await prisma.offer.findMany({
        where: { source },
        select: { external_id: true },
    });
    return new Set(rows.map((r) => r.external_id));
}

export async function getOffersByScore(profileEmbedding, offset, limit = 20, filters = {}) {
    const vectorStr = `[${profileEmbedding.join(',')}]`;

    const { whereClause, params } = buildWhereClause(filters, 2, 'o');

    let finalWhere = whereClause;
    let finalParams = [...params];
    let currentIdx = 2 + params.length;

    if (filters.minScore) {
        const scoreValue = parseFloat(filters.minScore) / 100;
        finalWhere += ` AND (1 - (o.offer_embedding <=> $1::vector)) >= $${currentIdx}`;
        finalParams.push(scoreValue);
        currentIdx++;
    }

    const allParams = [vectorStr, ...finalParams, limit, offset];
    const limitIdx = allParams.length - 1;
    const offsetIdx = allParams.length;

    return prisma.$queryRawUnsafe(
        `
    SELECT
      o.id, o.title, o.company, o.location, o.contract_type,
      o.salary_max, o.published_at, o.source, o.description,
      (1 - (o.offer_embedding <=> $1::vector)) AS score,
      COALESCE(ARRAY_AGG(s.name) FILTER (WHERE s.name IS NOT NULL), '{}') AS skills
    FROM offers o
    LEFT JOIN offer_skills os ON o.id = os.offer_id
    LEFT JOIN skills s ON os.skill_id = s.id
    WHERE o.is_active = true ${finalWhere}
      AND o.offer_embedding IS NOT NULL
    GROUP BY o.id
    ORDER BY score DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `,
        ...allParams,
    );
}

export async function getOffersByDate(offset, limit = 20, filters = {}) {
    // Pour getOffersByDate, il n'y a pas de vecteur, donc on commence les filtres à $1
    const { whereClause, params } = buildWhereClause(filters, 1, 'o');

    // Ordre des paramètres : [...filtres, limit, offset]
    const allParams = [...params, limit, offset];
    const limitIdx = allParams.length - 1;
    const offsetIdx = allParams.length;

    return prisma.$queryRawUnsafe(
        `
    SELECT
      o.id, o.title, o.company, o.location, o.contract_type,
      o.salary_max, o.published_at, o.source, o.description,
      COALESCE(ARRAY_AGG(s.name) FILTER (WHERE s.name IS NOT NULL), '{}') AS skills
    FROM offers o
    LEFT JOIN offer_skills os ON o.id = os.offer_id
    LEFT JOIN skills s ON os.skill_id = s.id
    WHERE o.is_active = true ${whereClause}
    GROUP BY o.id
    ORDER BY o.published_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `,
        ...allParams,
    );
}

export async function countActiveOffers(filters = {}, profileEmbedding = null) {
    const { whereClause, params } = buildWhereClause(filters, 1, 'o');

    let finalWhere = whereClause;
    let finalParams = [...params];
    let currentIdx = params.length + 1;

    if (filters.minScore && profileEmbedding) {
        const vectorStr = `[${profileEmbedding.join(',')}]`;
        const scoreValue = parseFloat(filters.minScore) / 100;
        finalWhere += ` AND o.offer_embedding IS NOT NULL AND (1 - (o.offer_embedding <=> $${currentIdx}::vector)) >= $${currentIdx + 1}`;
        finalParams.push(vectorStr, scoreValue);
    } else if (filters.minScore) {
        // Si minScore est présent mais pas l'embedding, on ne peut pas filtrer par score
        // On pourrait choisir de retourner 0 ou d'ignorer le filtre. Ici on l'ignore (comportement actuel).
    }
    const result = await prisma.$queryRawUnsafe(
        `SELECT COUNT(DISTINCT o.id)::int AS total FROM offers o WHERE o.is_active = true ${finalWhere}`,
        ...finalParams,
    );
    return Number(result[0].total);
}

function buildWhereClause(filters, startIdx = 1, alias = '') {
    const prefix = alias ? `${alias}.` : '';
    let whereClause = '';
    const params = [];
    let paramIdx = startIdx;

    if (filters.search) {
        whereClause += ` AND (${prefix}title ILIKE $${paramIdx} OR ${prefix}company ILIKE $${paramIdx})`;
        params.push(`%${filters.search}%`);
        paramIdx++;
    }
    if (filters.contractType) {
        whereClause += ` AND ${prefix}contract_type = $${paramIdx}`;
        params.push(filters.contractType);
        paramIdx++;
    }
    if (filters.location) {
        whereClause += ` AND ${prefix}location ILIKE $${paramIdx}`;
        params.push(`%${filters.location}%`);
        paramIdx++;
    }
    if (filters.source) {
        whereClause += ` AND ${prefix}source = $${paramIdx}`;
        params.push(filters.source);
        paramIdx++;
    }
    if (filters.salaryMin) {
        // L'offre doit pouvoir atteindre au moins le minimum demandé
        whereClause += ` AND COALESCE(${prefix}salary_max, ${prefix}salary_min) >= $${paramIdx}`;
        params.push(filters.salaryMin);
        paramIdx++;
    }
    if (filters.salaryMax) {
        // Le début de la fourchette de l'offre doit être inférieur ou égal au max demandé
        whereClause += ` AND COALESCE(${prefix}salary_min, ${prefix}salary_max) <= $${paramIdx}`;
        params.push(filters.salaryMax);
        paramIdx++;
    }

    if (filters.workMode) {
        if (filters.workMode === 'Full Remote') {
            whereClause += ` AND (${prefix}description ILIKE $${paramIdx} OR ${prefix}description ILIKE $${paramIdx + 1})`;
            params.push('%remote%', '%télétravail%');
            paramIdx += 2;
        } else if (filters.workMode === 'Hybride') {
            whereClause += ` AND ${prefix}description ILIKE $${paramIdx}`;
            params.push('%hybride%');
            paramIdx++;
        } else if (filters.workMode === 'Présentiel') {
            whereClause += ` AND (${prefix}description IS NULL OR NOT (${prefix}description ILIKE $${paramIdx} OR ${prefix}description ILIKE $${paramIdx + 1}))`;
            params.push('%remote%', '%télétravail%');
            paramIdx += 2;
        }
    }

    return { whereClause, params };
    
    return prisma.$queryRawUnsafe(
        `
    SELECT COUNT(DISTINCT o.id) as count
    FROM offers o
    LEFT JOIN offer_skills os ON o.id = os.offer_id
    LEFT JOIN skills s ON os.skill_id = s.id
    WHERE o.is_active = true ${finalWhere}
  `,
        ...allParams,
    ).then((rows) => parseInt(rows[0].count));
}

export async function findOfferById(offerId) {
    return prisma.$queryRawUnsafe(
        `
    SELECT
      o.id, o.title, o.company, o.location, o.contract_type,
      o.salary_max, o.published_at, o.source, o.description,
      COALESCE(ARRAY_AGG(s.name) FILTER (WHERE s.name IS NOT NULL), '{}') AS skills
    FROM offers o
    LEFT JOIN offer_skills os ON o.id = os.offer_id
    LEFT JOIN skills s ON os.skill_id = s.id
    WHERE o.id = $1 AND o.is_active = true
    GROUP BY o.id
  `,
        offerId,
    ).then((rows) => rows[0] || null);
}

export async function findOfferByIdWithScore(offerId, profileEmbedding) {
    const vectorStr = `[${profileEmbedding.join(',')}]`;

    return prisma.$queryRawUnsafe(
        `
    SELECT
      o.id, o.title, o.company, o.location, o.contract_type,
      o.salary_max, o.published_at, o.source, o.description,
      (1 - (o.offer_embedding <=> $1::vector)) AS score,
      COALESCE(ARRAY_AGG(s.name) FILTER (WHERE s.name IS NOT NULL), '{}') AS skills
    FROM offers o
    LEFT JOIN offer_skills os ON o.id = os.offer_id
    LEFT JOIN skills s ON os.skill_id = s.id
    WHERE o.id = $2 AND o.is_active = true
    GROUP BY o.id
  `,
        vectorStr,
        offerId,
    ).then((rows) => rows[0] || null);
}

// Fonctions pour la sauvegarde d'offres
export async function saveOfferForUser(userId, offerId) {
    return prisma.savedOffer.create({
        data: {
            user_id: userId,
            offer_id: offerId,
        },
        include: {
            offer: true,
            user: true,
        },
    });
}

export async function isSavedOffer(userId, offerId) {
    return prisma.savedOffer.findUnique({
        where: {
            user_id_offer_id: {
                user_id: userId,
                offer_id: offerId,
            },
        },
    });
}

export async function unsaveOfferForUser(userId, offerId) {
    const result = await prisma.savedOffer.deleteMany({
        where: {
            user_id: userId,
            offer_id: offerId,
        },
    });
    return result.count;
}

export async function getSavedOffersForUser(userId) {
    return prisma.$queryRawUnsafe(
        `
    SELECT
      o.id, o.title, o.company, o.location, o.contract_type,
      o.salary_max, o.published_at, o.source, o.description,
      COALESCE(ARRAY_AGG(s.name) FILTER (WHERE s.name IS NOT NULL), '{}') AS skills
    FROM saved_offers so
    INNER JOIN offers o ON so.offer_id = o.id
    LEFT JOIN offer_skills os ON o.id = os.offer_id
    LEFT JOIN skills s ON os.skill_id = s.id
    WHERE so.user_id = $1 AND o.is_active = true
    GROUP BY o.id, so.saved_at
    ORDER BY so.saved_at DESC
  `,
        userId,
    );
}
}