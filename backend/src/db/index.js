// backend/src/db/index.js
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
  host:     process.env.POSTGRES_HOST     || 'localhost',
  port:     parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB       || 'jobdb',
  user:     process.env.POSTGRES_USER     || 'postgres',
  password: process.env.POSTGRES_PASSWORD,
  max: 10,          // connexions simultanées max dans le pool
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// Vérification de la connexion au démarrage
pool.on('error', (err) => {
  console.error('[DB] Erreur inattendue sur le pool :', err.message);
});

/**
 * Exécute une requête SQL paramétrée.
 * @param {string} text  - Requête SQL avec placeholders $1, $2…
 * @param {any[]}  params - Valeurs des paramètres
 */
export async function query(text, params = []) {
  const client = await pool.connect();
  try {
    return await client.query(text, params);
  } finally {
    client.release();
  }
}

export default pool;
