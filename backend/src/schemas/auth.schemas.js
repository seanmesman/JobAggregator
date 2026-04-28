// backend/src/schemas/auth.schemas.js
import { z } from 'zod';

export const registerSchema = z.object({
  email: z
    .string({ required_error: 'Email requis' })
    .email('Format email invalide')
    .max(255, 'Email trop long')
    .toLowerCase()
    .trim(),

  password: z
    .string({ required_error: 'Mot de passe requis' })
    .min(8, 'Mot de passe trop court (8 caractères minimum)')
    .max(128, 'Mot de passe trop long'),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email requis' })
    .email('Format email invalide')
    .toLowerCase()
    .trim(),

  password: z
    .string({ required_error: 'Mot de passe requis' })
    .min(1, 'Mot de passe requis'),
});
