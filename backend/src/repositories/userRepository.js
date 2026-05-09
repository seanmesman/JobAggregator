import { prisma } from '../db/index.js';

/**
 * Trouve un utilisateur par email.
 * @param {string} email
 * @returns {Promise<object|null>}
 */
export async function findByEmail(email) {
    return await prisma.user.findUnique({
        where: { email },
    });
}

/**
 * Trouve un utilisateur par son ID.
 * @param {number} id - Int (Prisma schema uses Int autoincrement)
 * @returns {Promise<object|null>}
 */
export async function findById(id) {
    return await prisma.user.findUnique({
        where: { id: parseInt(id) },
    });
}

/**
 * Crée un nouvel utilisateur.
 * @param {string} email
 * @param {string} hashedPassword - Hash bcrypt, jamais le mot de passe brut
 * @returns {Promise<object>} - Utilisateur créé (sans le mot de passe dans l'idéal, mais on suit le schéma)
 */
export async function createUser(email, hashedPassword) {
    return await prisma.user.create({
        data: {
            email,
            password: hashedPassword,
        },
        select: {
            id: true,
            email: true,
            role: true,
            created_at: true,
        },
    });
}

/**
 * Vérifie si un email est déjà utilisé.
 * @param {string} email
 * @returns {Promise<boolean>}
 */
export async function emailExists(email) {
    const count = await prisma.user.count({
        where: { email },
    });
    return count > 0;
}

/**
 * Met à jour les informations de base d'un utilisateur et ses compétences.
 * @param {number} userId
 * @param {object} data - { firstName, lastName, bio, skills }
 * @returns {Promise<object>}
 */
export async function updateProfile(userId, { firstName, lastName, bio, skills }) {
    return await prisma.$transaction(async (tx) => {
        // 1. Mise à jour du nom et de la bio
        const user = await tx.user.update({
            where: { id: userId },
            data: { first_name: firstName, last_name: lastName, bio },
        });

        // 2. Si des compétences sont fournies, on synchronise
        if (skills) {
            // On récupère les IDs des skills (création si inexistants)
            const skillIds = await Promise.all(
                skills.map(async (name) => {
                    const s = await tx.skill.upsert({
                        where: { name },
                        update: {},
                        create: { name },
                    });
                    return s.id;
                }),
            );

            // Suppression des anciennes liaisons
            await tx.userSkill.deleteMany({
                where: { user_id: userId },
            });

            // Création des nouvelles liaisons
            if (skillIds.length > 0) {
                await tx.userSkill.createMany({
                    data: skillIds.map((sid) => ({
                        user_id: userId,
                        skill_id: sid,
                    })),
                });
            }
        }

        return user;
    });
}

/**
 * Met à jour l'embedding vectoriel du profil.
 * Prisma ne supporte pas nativement le type 'vector', on passe par du SQL brut.
 * @param {number} userId
 * @param {number[]} vector - Tableau de 384 nombres
 */
export async function updateProfileEmbedding(userId, vector) {
    const vectorSql = `[${vector.join(',')}]`;
    return await prisma.$executeRawUnsafe(`UPDATE users SET profile_embedding = $1::vector WHERE id = $2`, vectorSql, userId);
}

/**
 * Récupère un utilisateur avec ses compétences liées.
 * @param {number} id
 * @returns {Promise<object|null>}
 */
export async function findByIdWithSkills(id) {
    return await prisma.user.findUnique({
        where: { id: parseInt(id) },
        include: {
            skills: {
                include: {
                    skill: true,
                },
            },
        },
    });
}
