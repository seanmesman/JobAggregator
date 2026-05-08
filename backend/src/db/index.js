import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const connectionString = process.env.DATABASE_URL;

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({ adapter });

/**
 * Helper pour maintenir la compatibilité avec le code existant
 * qui utilise des requêtes SQL brutes.
 */
export async function query(text, params = []) {
    // Prisma $queryRawUnsafe retourne directement le tableau de résultats
    const rows = await prisma.$queryRawUnsafe(text, ...params);
    return { rows };
}

export default pool;
