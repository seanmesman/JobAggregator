import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import logger from './logger.js';

import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import offerRoutes from './routes/offer.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

// ─── Sécurité HTTP ──────────────────────────────────────────────────────────
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
);

// CORS strict : uniquement le frontend autorisé, avec cookies
const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(
    cors({
        origin: allowedOrigin,
        credentials: true, // obligatoire pour transmettre les cookies httpOnly
    }),
);

// ─── Parsing ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(cookieParser());

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/admin', adminRoutes);

// ─── Health check ───────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── 404 catch-all ──────────────────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ error: 'Route introuvable' });
});

// ─── Gestionnaire d'erreurs global ──────────────────────────────────────────
app.use((err, _req, res, _next) => {
    logger.error({ err: err.stack || err.message }, '[APP] Erreur non gérée');
    res.status(500).json({ error: 'Erreur interne du serveur' });
});

export default app;
