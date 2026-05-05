// backend/src/services/embeddingClient.js
import axios from 'axios';

const BASE_URL = process.env.EMBEDDING_URL;
const TIMEOUT  = Number(process.env.EMBEDDING_TIMEOUT_MS);

const http = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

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

  const response = await http.post('/embed', { text });
  const { embedding } = response.data ?? {};

  if (!Array.isArray(embedding) || embedding.length !== 384) {
    throw new Error(`Réponse /embed invalide (length=${embedding?.length})`);
  }

  return embedding;
}