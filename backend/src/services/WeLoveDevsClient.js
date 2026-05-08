const BASE_URL = process.env.WELD_API_URL ?? 'https://epi-api.welovedevs.com';
const API_KEY = process.env.WELD_API_KEY;
const PAGE_SIZE = Number(process.env.WELD_PAGE_SIZE ?? 50);
const RATE_LIMIT_MS = 2000; // Augmenté à 2s pour éviter les 429 (Too Many Requests)

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Itère sur toutes les offres WeLoveDevs page par page, en respectant le rate limit.
 *
 * Implémenté en async generator pour streamer les résultats au fil de l'eau
 * (évite de tout charger en RAM si jamais le total dépasse plusieurs milliers).
 *
 * @param {object} [options]
 * @param {string} [options.q] - Filtre textuel optionnel (ex: 'React')
 * @param {number} [options.maxPages] - Limite le nombre de pages (utile en dev/test)
 * @yields {object} - Une offre brute issue de l'API
 */
export async function* fetchAllOffers({ q, maxPages = Infinity } = {}) {
    if (!API_KEY) {
        throw new Error('WELD_API_KEY manquant — vérifier le .env');
    }

    let page = 0;
    let total = null;

    while (page < maxPages) {
        const url = new URL('/v1', BASE_URL);
        url.searchParams.append('size', PAGE_SIZE);
        url.searchParams.append('page', page);
        if (q) url.searchParams.append('q', q);

        let response;
        try {
            response = await fetch(url.toString(), {
                method: 'GET',
                headers: {
                    'X-API-Key': API_KEY,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`Status ${response.status}`);
            }
        } catch (err) {
            throw new Error(`Échec WeLoveDevs page ${page}: ${err.message}`);
        }

        const data = await response.json();
        const { totalCount, values } = data ?? {};

        if (!Array.isArray(values) || values.length === 0) {
            break;
        }

        if (total === null) {
            total = totalCount ?? 0;
        }

        for (const offer of values) {
            yield offer;
        }

        // Sortie anticipée si on a déjà parcouru tout le catalogue annoncé
        const offersFetched = (page + 1) * PAGE_SIZE;
        if (total !== null && offersFetched >= total) {
            break;
        }

        page += 1;

        // Rate limit : on attend AVANT la prochaine requête
        await delay(RATE_LIMIT_MS);
    }
}
