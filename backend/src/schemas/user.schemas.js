import { z } from 'zod';

/**
 * Schéma de validation pour la mise à jour du profil utilisateur.
 * Tous les champs sont optionnels pour permettre des mises à jour partielles.
 */
export const updateProfileSchema = z.object({
    firstName: z.string().min(1, 'Le prénom doit contenir au moins 1 caractère').max(100, 'Le prénom est trop long').optional(),
    lastName: z.string().min(1, 'Le nom doit contenir au moins 1 caractère').max(100, 'Le nom est trop long').optional(),

    bio: z.string().max(1000, 'La bio ne doit pas dépasser 1000 caractères').optional(),
    city: z.string().max(255).optional(),
    languages: z.array(z.string().min(1).max(50)).max(10, 'Maximum 10 langues autorisées').optional(),

    // On attend une liste de noms de compétences (ex: ["React", "Node.js"])
    skills: z.array(z.string().min(1).max(50)).max(20, 'Maximum 20 compétences autorisées').optional(),
});
