// backend/src/middlewares/validate.js

/**
 * Middleware de validation Zod.
 * Valide req.body contre le schéma fourni.
 * En cas d'échec, renvoie HTTP 400 avec la liste des erreurs.
 * En cas de succès, remplace req.body par les données parsées (typées + sanitisées).
 *
 * @param {import('zod').ZodSchema} schema
 */
export function validate(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                error: 'Données invalides',
                details: result.error.issues.map((issue) => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                })),
            });
        }

        // req.body est maintenant typé + sanitisé par Zod
        req.body = result.data;
        next();
    };
}
