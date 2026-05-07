import { z } from 'zod';

export const listOffersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
});
