// backend/src/services/adminService.js
import { prisma } from '../db/index.js';
import { logAction, AUDIT_ACTIONS } from './auditService.js';

/**
 * Couche Service : toute la logique métier, aucune connaissance de req/res.
 * Les erreurs lancées portent un .statusCode lu par le controller.
 *
 * Les fonctions qui modifient l'état acceptent un paramètre `actor = { id, ip }`
 * pour la journalisation d'audit. Les fonctions de lecture seule n'en ont pas besoin.
 */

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
        data,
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

/**
 * Change le rôle d'un utilisateur.
 * Règle métier : un admin ne peut pas modifier son propre rôle (anti-lockout).
 *
 * @param {string|number} id        id de la cible
 * @param {string} newRole          'user' | 'admin'
 * @param {{id: number, ip?: string}} actor
 */
export async function changeUserRole(id, newRole, actor) {
    const userId = parseInt(id, 10);
    if (Number.isNaN(userId)) {
        const err = new Error('Id utilisateur invalide');
        err.statusCode = 400;
        throw err;
    }

    if (userId === actor.id) {
        const err = new Error('Vous ne pouvez pas modifier votre propre rôle');
        err.statusCode = 403;
        throw err;
    }

    const before = await prisma.user.findUnique({ where: { id: userId } });
    if (!before) {
        const err = new Error('Utilisateur introuvable');
        err.statusCode = 404;
        throw err;
    }

    const user = await prisma.user.update({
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

    logAction({
        userId: actor.id,
        action: AUDIT_ACTIONS.USER_ROLE_CHANGED,
        targetType: 'user',
        targetId: user.id,
        metadata: {
            target_email: user.email,
            old_role: before.role,
            new_role: user.role,
        },
        ip: actor.ip,
    });

    return user;
}

export async function deleteUser(id, actor) {
    const userId = parseInt(id, 10);
    if (Number.isNaN(userId)) {
        const err = new Error('Id utilisateur invalide');
        err.statusCode = 400;
        throw err;
    }

    if (userId === actor.id) {
        const err = new Error('Vous ne pouvez pas supprimer votre propre compte');
        err.statusCode = 403;
        throw err;
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
        const err = new Error('Utilisateur introuvable');
        err.statusCode = 404;
        throw err;
    }

    await prisma.user.delete({ where: { id: userId } });

    logAction({
        userId: actor.id,
        action: AUDIT_ACTIONS.USER_DELETED,
        targetType: 'user',
        targetId: target.id,
        metadata: {
            target_email: target.email,
            target_role: target.role,
        },
        ip: actor.ip,
    });
}

//  OFFERS
// ─────────────────────────────────────────────────────────────────────────────

export async function listOffers({ page = 1, limit = 20, search, isActive }) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const where = {};
    if (search) {
        where.OR = [
            { title: { contains: search, mode: 'insensitive' } },
            { company: { contains: search, mode: 'insensitive' } },
        ];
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
        data,
        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
        },
    };
}

export async function toggleOfferActive(id, isActive, actor) {
    const offerId = parseInt(id, 10);
    if (Number.isNaN(offerId)) {
        const err = new Error("Id d'offre invalide");
        err.statusCode = 400;
        throw err;
    }

    const before = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!before) {
        const err = new Error('Offre introuvable');
        err.statusCode = 404;
        throw err;
    }

    const offer = await prisma.offer.update({
        where: { id: offerId },
        data: { is_active: isActive },
        select: {
            id: true,
            title: true,
            company: true,
            is_active: true,
        },
    });

    logAction({
        userId: actor.id,
        action: isActive ? AUDIT_ACTIONS.OFFER_ACTIVATED : AUDIT_ACTIONS.OFFER_DEACTIVATED,
        targetType: 'offer',
        targetId: offer.id,
        metadata: {
            title: offer.title,
            company: offer.company,
            previous: before.is_active,
        },
        ip: actor.ip,
    });

    return offer;
}

export async function deleteOffer(id, actor) {
    const offerId = parseInt(id, 10);
    if (Number.isNaN(offerId)) {
        const err = new Error("Id d'offre invalide");
        err.statusCode = 400;
        throw err;
    }

    const target = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!target) {
        const err = new Error('Offre introuvable');
        err.statusCode = 404;
        throw err;
    }

    await prisma.offer.delete({ where: { id: offerId } });

    logAction({
        userId: actor.id,
        action: AUDIT_ACTIONS.OFFER_DELETED,
        targetType: 'offer',
        targetId: target.id,
        metadata: {
            title: target.title,
            company: target.company,
            source: target.source,
        },
        ip: actor.ip,
    });
}

//  INGESTION
// ─────────────────────────────────────────────────────────────────────────────

const ingestionState = {
    status: 'idle',
    lastRun: null,
    lastResult: null,
    lastError: null,
};

export async function triggerIngestion(actor) {
    if (ingestionState.status === 'running') {
        const err = new Error('Une ingestion est déjà en cours');
        err.statusCode = 409;
        throw err;
    }

    ingestionState.status = 'running';
    const startedAt = new Date();

    logAction({
        userId: actor.id,
        action: AUDIT_ACTIONS.INGESTION_TRIGGERED,
        targetType: 'ingestion',
        targetId: null,
        metadata: { started_at: startedAt.toISOString() },
        ip: actor.ip,
    });

    //  À brancher : remplacer ce stub par l'appel réel au service d'ingestion
    //    Exemple : import { runFullIngestion } from '../cron/ingestionCron.js';
    //              const result = await runFullIngestion();
    setImmediate(async () => {
        try {
            // const result = await runFullIngestion();
            const result = { welovedevs: { inserted: 0, updated: 0 }, csv: { inserted: 0, updated: 0 } };
            ingestionState.status = 'idle';
            ingestionState.lastRun = new Date();
            ingestionState.lastResult = result;
            ingestionState.lastError = null;
        } catch (err) {
            ingestionState.status = 'error';
            ingestionState.lastRun = new Date();
            ingestionState.lastError = err.message;
        }
    });

    return { message: 'Ingestion déclenchée', startedAt };
}

export function getIngestionStatus() {
    return { ...ingestionState };
}

//  STATS
// ─────────────────────────────────────────────────────────────────────────────

export async function getStats() {
    const [totalUsers, totalAdmins, totalOffers, activeOffers] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: 'admin' } }),
        prisma.offer.count(),
        prisma.offer.count({ where: { is_active: true } }),
    ]);

    return {
        users: { total: totalUsers, admins: totalAdmins },
        offers: {
            total: totalOffers,
            active: activeOffers,
            inactive: totalOffers - activeOffers,
        },
        lastIngestion: ingestionState.lastRun,
    };
}