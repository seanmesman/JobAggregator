import { prisma } from '../db/index.js';
import { runIngestion } from './ingestionService.js';

let isIngesting = false;

//  USERS
// ─────────────────────────────────────────────────────────────────────────────

export async function listUsers({ page = 1, limit = 20, search, role }) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const where = {};
    if (search) where.email = { contains: search, mode: 'insensitive' };
    if (role) where.role = role;

    const [data, total] = await Promise.all([
        prisma.user.findMany({
            where,
            skip,
            take: safeLimit,
            orderBy: { created_at: 'desc' },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                city: true,
                created_at: true,
                last_seen_at: true,
            },
        }),
        prisma.user.count({ where }),
    ]);

    return {
        users: data,
        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
        },
    };
}

export async function getUserById(id) {
    const userId = parseInt(id, 10);
    if (Number.isNaN(userId)) {
        const err = new Error('Id utilisateur invalide');
        err.statusCode = 400;
        throw err;
    }

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            bio: true,
            city: true,
            created_at: true,
            last_seen_at: true,
        },
    });

    if (!user) {
        const err = new Error('Utilisateur introuvable');
        err.statusCode = 404;
        throw err;
    }

    return user;
}

export async function changeUserRole(id, newRole, requesterId) {
    const userId = parseInt(id, 10);
    if (Number.isNaN(userId)) {
        const err = new Error('Id utilisateur invalide');
        err.statusCode = 400;
        throw err;
    }

    if (userId === requesterId) {
        const err = new Error('Vous ne pouvez pas modifier votre propre rôle');
        err.statusCode = 403;
        throw err;
    }

    const exists = await prisma.user.findUnique({ where: { id: userId } });
    if (!exists) {
        const err = new Error('Utilisateur introuvable');
        err.statusCode = 404;
        throw err;
    }

    return prisma.user.update({
        where: { id: userId },
        data: { role: newRole },
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
        },
    });
}

export async function deleteUser(id, requesterId) {
    const userId = parseInt(id, 10);
    if (Number.isNaN(userId)) {
        const err = new Error('Id utilisateur invalide');
        err.statusCode = 400;
        throw err;
    }

    if (userId === requesterId) {
        const err = new Error('Vous ne pouvez pas supprimer votre propre compte');
        err.statusCode = 403;
        throw err;
    }

    const exists = await prisma.user.findUnique({ where: { id: userId } });
    if (!exists) {
        const err = new Error('Utilisateur introuvable');
        err.statusCode = 404;
        throw err;
    }

    await prisma.user.delete({ where: { id: userId } });
}

//  OFFERS
// ─────────────────────────────────────────────────────────────────────────────

export async function listOffers({ page = 1, limit = 20, search, isActive }) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const where = {};
    if (search) {
        where.OR = [{ title: { contains: search, mode: 'insensitive' } }, { company: { contains: search, mode: 'insensitive' } }];
    }
    if (isActive !== undefined) {
        where.is_active = isActive === 'true' || isActive === true;
    }

    const [data, total] = await Promise.all([
        prisma.offer.findMany({
            where,
            skip,
            take: safeLimit,
            orderBy: { created_at: 'desc' },
            select: {
                id: true,
                external_id: true,
                title: true,
                company: true,
                location: true,
                contract_type: true,
                source: true,
                is_active: true,
                published_at: true,
                created_at: true,
            },
        }),
        prisma.offer.count({ where }),
    ]);

    return {
        offers: data,
        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
        },
    };
}

export async function toggleOfferActive(id, isActive) {
    const offerId = parseInt(id, 10);
    if (Number.isNaN(offerId)) {
        const err = new Error("Id d'offre invalide");
        err.statusCode = 400;
        throw err;
    }

    const exists = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!exists) {
        const err = new Error('Offre introuvable');
        err.statusCode = 404;
        throw err;
    }

    return prisma.offer.update({
        where: { id: offerId },
        data: { is_active: isActive },
        select: {
            id: true,
            title: true,
            company: true,
            is_active: true,
        },
    });
}

export async function deleteOffer(id) {
    const offerId = parseInt(id, 10);
    if (Number.isNaN(offerId)) {
        const err = new Error("Id d'offre invalide");
        err.statusCode = 400;
        throw err;
    }

    const exists = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!exists) {
        const err = new Error('Offre introuvable');
        err.statusCode = 404;
        throw err;
    }

    await prisma.offer.delete({ where: { id: offerId } });
}

//  INGESTION
// ─────────────────────────────────────────────────────────────────────────────

export async function triggerIngestion() {
    if (isIngesting) {
        const err = new Error('Une ingestion est déjà en cours');
        err.statusCode = 409;
        throw err;
    }

    isIngesting = true;

    try {
        console.log('[ADMIN] Lancement de l\'ingestion manuelle...');
        const stats = await runIngestion();
        console.log(`[ADMIN] Ingestion terminée : ${stats.inserted} insérées, ${stats.updated} mises à jour.`);
        return { message: 'Ingestion terminée', stats };
    } catch (err) {
        console.error(`[ADMIN] Erreur lors de l'ingestion manuelle: ${err.message}`);
        throw err;
    } finally {
        isIngesting = false;
    }
}

//  STATS
// ─────────────────────────────────────────────────────────────────────────────

export async function getStats() {
    const [totalUsers, totalOffers, offersBySource, offersByContract, recentUsers] = await Promise.all([
        prisma.user.count(),
        prisma.offer.count(),
        prisma.offer.groupBy({ by: ['source'], _count: { _all: true } }),
        prisma.offer.groupBy({ by: ['contract_type'], _count: { _all: true } }),
        prisma.user.findMany({
            take: 5,
            orderBy: { created_at: 'desc' },
            select: { id: true, firstName: true, lastName: true, email: true, role: true, created_at: true },
        }),
    ]);

    // Transformer le groupBy en Record
    const offersPerSource = offersBySource.reduce((acc, curr) => ({ ...acc, [curr.source]: curr._count._all }), {});
    const offersPerContractType = offersByContract.reduce((acc, curr) => ({ ...acc, [curr.contract_type]: curr._count._all }), {});

    return {
        totalUsers,
        totalOffers,
        offersPerSource,
        offersPerContractType,
        recentUsers,
    };
}
