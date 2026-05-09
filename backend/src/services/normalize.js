// backend/src/services/normalize.js

/**
 * Transforme une offre brute issue de l'API WeLoveDevs au format de la table `offers`.
 */
export function normalizeOffer(_raw) {
    const raw = _raw;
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
        skills: extractSkills(raw),
        published_at: microsToDate(raw.publishDate),
        source: 'welovedevs',
        is_active: true,
    };
}

/**
 * Construit le texte qui servira au calcul de l'embedding sémantique.
 */
export function buildEmbeddingText(normalized, _raw) {
    const parts = [normalized.title];

    if (normalized.description) {
        parts.push(normalized.description);
    }

    if (Array.isArray(normalized.skills) && normalized.skills.length > 0) {
        parts.push(`Compétences : ${normalized.skills.join(', ')}`);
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
    const type = Array.isArray(raw?.contractTypes) ? raw.contractTypes[0] : null;
    if (!type) return null;

    const mapping = {
        permanent: 'CDI',
        'fixed-term': 'CDD',
        freelance: 'Freelance',
        internship: 'Stage',
        apprenticeship: 'Alternance',
    };

    return mapping[type] || truncate(type, 50);
}

/**
 * Transforme une ligne brute de CSV en objet Offre normalisé.
 */
export function normalizeCSVOffer(row) {
    const externalId = (row.ref || '').trim();
    const title = (row.intitule_poste || '').trim();

    if (!externalId || !title) return null;

    const ville = row.ville ? row.ville.trim() : null;
    const avantages = row.avantages_resume ? row.avantages_resume.trim() : '';
    const descCourte = row.description_courte ? row.description_courte.trim() : '';

    let published_at = new Date();
    if (row.date_debut) {
        const d = new Date(row.date_debut);
        if (!isNaN(d.getTime())) {
            published_at = d;
        }
    }

    return {
        external_id: externalId,
        title: truncate(title, 255),
        company: row.enseigne ? truncate(row.enseigne.trim(), 255) : null,
        location: ville ? truncate(ville, 255) : null,
        contract_type: row.type_contrat ? truncate(row.type_contrat.trim(), 50) : null,
        description: [avantages, descCourte].filter(Boolean).join('\n') || null,
        salary_min: null,
        salary_max: null,
        skills: null,
        published_at,
        source: 'csv-offres',
        is_active: true,
    };
}

function extractSalary(raw, key) {
    const value = raw?.details?.salary?.[key];
    return Number.isFinite(value) ? value : null;
}

function extractSkills(raw) {
    if (Array.isArray(raw?.skillsList)) {
        const skills = raw.skillsList.map((s) => s?.name).filter(Boolean);
        return skills.length > 0 ? skills : null;
    }
    return null;
}

/**
 * WeLoveDevs renvoie ses timestamps en MICROSECONDES.
 */
function microsToDate(microsTimestamp) {
    if (!Number.isFinite(microsTimestamp)) return null;
    const ms = Math.floor(microsTimestamp / 1000);
    const date = new Date(ms);
    return isNaN(date.getTime()) ? null : date;
}
