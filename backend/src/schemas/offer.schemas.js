import { z } from 'zod';

export const listOffersQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    search: z.string().optional(),
    contractType: z.string().optional(),
    location: z.string().optional(),
    salaryMin: z.coerce.number().optional(),
    salaryMax: z.coerce.number().optional(),
    source: z.string().optional(),
    minScore: z.coerce.number().optional(),
    workMode: z.string().optional(),
});
