import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import * as userRepo from '../repositories/userRepository.js';

const BCRYPT_WORK_FACTOR = 12; // ~300ms sur CPU standard → brute force non rentable

/**
 * Inscrit un nouvel utilisateur.
 * @param {string} email
 * @param {string} password - Mot de passe brut (sera haché ici)
 * @param {string} firstName
 * @param {string} lastName
 * @returns {Promise<{ user: object, token: string }>}
 * @throws {Error} Si l'email est déjà utilisé
 */
export async function register(email, password, firstName, lastName) {
    const exists = await userRepo.emailExists(email);
    if (exists) {
        const err = new Error('Cet email est déjà utilisé');
        err.statusCode = 409;
        throw err;
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_WORK_FACTOR);
    const user = await userRepo.createUser(email, hashedPassword, firstName, lastName);
    const token = generateToken(user);

    return { user, token };
}

/**
 * Authentifie un utilisateur.
 * @param {string} email
 * @param {string} password - Mot de passe brut
 * @returns {Promise<{ user: object, token: string }>}
 * @throws {Error} Si les identifiants sont invalides
 */
export async function login(email, password) {
    const user = await userRepo.findByEmail(email);

    // bcrypt.compare tourne même si user est null pour éviter les timing attacks
    // (pas de réponse plus rapide quand l'email n'existe pas)
    const passwordHash = user?.password ?? '$2b$12$invalidhashfortimingprotection000000000000000000000';
    const isValid = await bcrypt.compare(password, passwordHash);

    if (!user || !isValid) {
        const err = new Error('Email ou mot de passe incorrect');
        err.statusCode = 401;
        throw err;
    }

    const token = generateToken(user);
    // On ne renvoie pas le hash du mot de passe
    const { password: _pw, ...safeUser } = user;

    return { user: safeUser, token };
}

/**
 * Récupère le profil de l'utilisateur connecté (depuis req.user).
 * @param {string} userId - UUID extrait du JWT par le middleware auth
 * @returns {Promise<object>}
 */
export async function getMe(userId) {
    const user = await userRepo.findById(userId);
    if (!user) {
        const err = new Error('Utilisateur introuvable');
        err.statusCode = 404;
        throw err;
    }
    return user;
}

// --- Helpers privés ---

function generateToken(user) {
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
}
