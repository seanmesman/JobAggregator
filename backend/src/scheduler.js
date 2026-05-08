import cron from 'node-cron';
import { runIngestion } from './services/ingestionService.js';

/**
 * Initialise les tâches planifiées du backend.
 */
export function initScheduler() {
    const SCHEDULE = process.env.CRON_SCHEDULE || '0 * * * *';

    console.log(`[SCHEDULER] Initialisation du planning : "${SCHEDULE}"`);

    // Tâche d'ingestion WeLoveDevs
    cron.schedule(SCHEDULE, async () => {
        const now = new Date().toLocaleString('fr-FR', {
            timeZone: 'Europe/Paris',
        });
        console.log(`\n[${now}] Début de l'ingestion automatique (Cron interne)`);

        try {
            const stats = await runIngestion();
            console.log('Ingestion automatique terminée');
            console.log('Stats:', JSON.stringify(stats));
        } catch (err) {
            console.error("Erreur pendant l'ingestion automatique:", err.message);
        }
    });

    // Lancement au démarrage si configuré
    if (process.env.RUN_ON_STARTUP === 'true') {
        console.log("[SCHEDULER] Lancement d'une ingestion immédiate au démarrage...");
        runIngestion().catch((err) => console.error('Erreur ingestion initiale:', err.message));
    }
}
