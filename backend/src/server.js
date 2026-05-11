import 'dotenv/config';
import app from './app.js';
import pool, { prisma } from './db/index.js';
import { initScheduler } from './scheduler.js';

const PORT = process.env.PORT || 3000;

async function start() {
    // Vérifie la connexion PostgreSQL et Prisma avant d'ouvrir le port HTTP
    try {
        // Test direct via pg pool
        const client = await pool.connect();
        client.release();
        console.log('[DB] Connexion PostgreSQL OK');

        // Test via Prisma
        await prisma.$connect();
        console.log('[DB] Connexion Prisma OK');
    } catch (err) {
        console.error('[DB] Impossible de se connecter à PostgreSQL :', err.message);
        process.exit(1);
    }

    // Initialisation du scheduler
    initScheduler();

    app.listen(PORT, () => {
        console.log(`[SERVER] API démarrée sur http://localhost:${PORT}`);
        console.log(`[SERVER] Environnement : ${process.env.NODE_ENV ?? 'development'}`);
    });
}

start();
