import cron from 'node-cron';
import { runIngestion } from './services/ingestionService.js';
import logger from './logger.js';

/**
 * Initialise les tâches planifiées du backend.
 */
export function initScheduler() {
    const SCHEDULE = process.env.CRON_SCHEDULE || '0 * * * *';

    logger.info({ schedule: SCHEDULE }, '[SCHEDULER] Initialisation du planning');

    // Tâche d'ingestion WeLoveDevs
    cron.schedule(SCHEDULE, async () => {
        logger.info({ action: 'cron_start' }, 'Début de l\'ingestion automatique (Cron interne)');

        try {
            const stats = await runIngestion();
            logger.info({ stats, action: 'cron_end' }, 'Ingestion automatique terminée');
        } catch (err) {
            logger.error({ err: err.message, action: 'cron_error' }, 'Erreur pendant l\'ingestion automatique');
        }
    });

    // Lancement au démarrage si configuré
    if (process.env.RUN_ON_STARTUP === 'true') {
        logger.info({ action: 'startup_ingestion' }, '[SCHEDULER] Lancement d\'une ingestion immédiate au démarrage...');
        runIngestion().catch((err) => logger.error({ err: err.message }, 'Erreur ingestion initiale'));
    }
}
