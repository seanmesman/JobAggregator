import { query } from '../db/index.js';


/**
 * Trouve un utilisateur par email.
 * @param {string} email
 * @returns {Promise<object|null>}
 */
export async function findByEmail(email) {
  const result = await query(
    'SELECT id, email, password, role, created_at FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] ?? null;
}

/**
 * Trouve un utilisateur par son ID.
 * @param {string} id - UUID
 * @returns {Promise<object|null>}
 */
export async function findById(id) {
  const result = await query(
    'SELECT id, email, role, created_at FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] ?? null;
}

/**
 * Crée un nouvel utilisateur.
 * @param {string} email
 * @param {string} hashedPassword - Hash bcrypt, jamais le mot de passe brut
 * @returns {Promise<object>} - Utilisateur créé (sans le mot de passe)
 */
export async function createUser(email, hashedPassword) {
  const result = await query(
    `INSERT INTO users (email, password)
     VALUES ($1, $2)
     RETURNING id, email, role, created_at`,
    [email, hashedPassword]
  );
  return result.rows[0];
}

/**
 * Vérifie si un email est déjà utilisé.
 * @param {string} email
 * @returns {Promise<boolean>}
 */
export async function emailExists(email) {
  const result = await query(
    'SELECT 1 FROM users WHERE email = $1',
    [email]
  );
  return result.rows.length > 0;
}
