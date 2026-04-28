import { prisma } from '../db/index.js';

/**
 * Trouve un utilisateur par email.
 * @param {string} email
 * @returns {Promise<object|null>}
 */
export async function findByEmail(email) {
  return await prisma.user.findUnique({
    where: { email }
  });
}

/**
 * Trouve un utilisateur par son ID.
 * @param {number} id - Int (Prisma schema uses Int autoincrement)
 * @returns {Promise<object|null>}
 */
export async function findById(id) {
  return await prisma.user.findUnique({
    where: { id: parseInt(id) }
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
      created_at: true
    }
  });
}

/**
 * Vérifie si un email est déjà utilisé.
 * @param {string} email
 * @returns {Promise<boolean>}
 */
export async function emailExists(email) {
  const count = await prisma.user.count({
    where: { email }
  });
  return count > 0;
}
