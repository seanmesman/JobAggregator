import 'dotenv/config';
import app from './app.js';
import pool from './db/index.js';

const PORT = process.env.PORT ?? 4000;

async function start() {
  // Vérifie la connexion PostgreSQL avant d'ouvrir le port HTTP
  try {
    const client = await pool.connect();
    client.release();
    console.log('[DB] Connexion PostgreSQL OK');
  } catch (err) {
    console.error('[DB] Impossible de se connecter à PostgreSQL :', err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`[SERVER] API démarrée sur http://localhost:${PORT}`);
    console.log(`[SERVER] Environnement : ${process.env.NODE_ENV ?? 'development'}`);
  });
}

start();
