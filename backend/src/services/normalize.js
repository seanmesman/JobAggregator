// backend/src/services/normalize.js

/**
 * Transforme une offre brute issue de l'API WeLoveDevs au format de la table `offers`.
 *
 * Fonction PURE — pas d'I/O, pas d'effet de bord. Couverte par tests unitaires.
 * Voir docs/weLoveDevsAPI.md §8 pour le mapping de référence.
 *
 * @param {object} raw - Objet `offer` retourné par l'API
 * @returns {object|null} - Offre normalisée prête à insérer, ou null si inexploitable
 */
export function normalizeOffer(raw) {
    if (!raw || typeof raw !== 'object') return null;

    // Champs minimaux obligatoires
    if (!raw.id || !raw.title) return null;

    // On ne stocke que les offres publiées
    if (raw.status && raw.status !== 'JOB_PUBLISHED') return null;

    return {
        external_id: String(raw.id),
        title: truncate(raw.title, 255),
        company: extractCompany(raw),
        location: extractLocation(raw),
        contract_type: extractContractType(raw),
        description: raw.descriptionPreview ?? null,
        salary_min: extractSalary(raw, 'min'),
        salary_max: extractSalary(raw, 'max'),
        published_at: microsToDate(raw.publishDate),
        source: 'welovedevs',
        is_active: true,
    };
}

/**
 * Construit le texte qui servira au calcul de l'embedding sémantique.
 * Concatène titre + description + compétences pour maximiser le signal.
 */
export function buildEmbeddingText(normalized, raw) {
    const parts = [normalized.title];

    if (normalized.description) {
        parts.push(normalized.description);
    }

    if (Array.isArray(raw?.skillsList)) {
        const skills = raw.skillsList
            .map((s) => s?.name)
            .filter(Boolean)
            .join(', ');
        if (skills) parts.push(`Compétences : ${skills}`);
    }

    return parts.join('\n').trim();
}

// --- Helpers internes ---

function truncate(str, max) {
    if (typeof str !== 'string') return null;
    return str.length > max ? str.slice(0, max) : str;
}

function extractCompany(raw) {
    const name = raw?.smallCompany?.companyName;
    return typeof name === 'string' ? truncate(name, 255) : null;
}

function extractLocation(raw) {
    if (Array.isArray(raw?.formattedPlaces) && raw.formattedPlaces[0]) {
        return truncate(raw.formattedPlaces[0], 255);
    }
    return null;
}

function extractContractType(raw) {
    if (Array.isArray(raw?.contractTypes) && raw.contractTypes[0]) {
        return truncate(raw.contractTypes[0], 50);
    }
    return null;
}

function extractSalary(raw, key) {
    const value = raw?.details?.salary?.[key];
    return Number.isFinite(value) ? value : null;
}

/**
 * WeLoveDevs renvoie ses timestamps en MICROSECONDES (pas millisecondes).
 * Cf. docs/weLoveDevsAPI.md §5 — diviser par 1000 pour obtenir un timestamp JS.
 */
function microsToDate(microsTimestamp) {
    if (!Number.isFinite(microsTimestamp)) return null;
    const ms = Math.floor(microsTimestamp / 1000);
    const date = new Date(ms);
    return isNaN(date.getTime()) ? null : date;
}
