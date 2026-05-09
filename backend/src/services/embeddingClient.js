// backend/src/services/embeddingClient.js

const BASE_URL = process.env.EMBEDDING_URL;

/**
 * Calcule l'embedding sémantique d'un texte via le microservice Python.
 * Modèle : sentence-transformers/all-MiniLM-L6-v2 → vecteur 384 dimensions.
 *
 * @param {string} text - Texte à embedder
 * @returns {Promise<number[]>} - Tableau de 384 nombres
 */
export async function embed(text) {
    if (typeof text !== 'string' || !text.trim()) {
        throw new Error('embed(): le texte doit être une chaîne non vide');
    }

    const response = await fetch(`${BASE_URL}/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
    });

    if (!response.ok) {
        throw new Error(`Échec /embed (status=${response.status})`);
    }

    const data = await response.json();
    const { embedding } = data ?? {};

    if (!Array.isArray(embedding) || embedding.length !== 384) {
        throw new Error(`Réponse /embed invalide (length=${embedding?.length})`);
    }

    return embedding;
}
