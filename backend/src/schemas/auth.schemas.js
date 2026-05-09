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

  firstName: z
    .string({ required_error: 'Prénom requis' })
    .min(1, 'Prénom requis')
    .max(100),

  lastName: z
    .string({ required_error: 'Nom requis' })
    .min(1, 'Nom requis')
    .max(100),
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
