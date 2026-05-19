import { z } from 'zod';

/**
 * PUT /api/admin/users/:id/role
 * Body : { role: 'user' | 'admin' }
 */
export const changeRoleSchema = z.object({
    role: z.enum(['user', 'admin'], {
        message: "Le rôle doit être 'user' ou 'admin'",
    }),
});

/**
 * PATCH /api/admin/offers/:id/active
 * Body : { is_active: boolean }
 */
export const toggleOfferActiveSchema = z.object({
    is_active: z.boolean({
        message: 'is_active doit être un booléen',
    }),
});