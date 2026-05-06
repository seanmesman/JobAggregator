/**
 * Utilitaire de nettoyage pour les données de test.
 * Supprime les utilisateurs et offres créés par les smoke tests.
 */

import { prisma } from '../../src/db/index.js';

async function cleanup() {
  console.log('🧹 Nettoyage des données de test...');

  try {
    // Supprimer les utilisateurs de test (commençant par test- ou auth-test-)
    const userDelete = await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { startsWith: 'test-' } },
          { email: { startsWith: 'auth-test-' } }
        ]
      }
    });

    // Optionnel : on ne supprime pas forcément les offres car elles sont utiles,
    // mais si tu veux un reset complet, décommente la ligne suivante :
    // await prisma.offer.deleteMany({});

    console.log(`✅ ${userDelete.count} utilisateurs de test supprimés.`);
    console.log('✨ Base de données propre !');

  } catch (error) {
    console.error('❌ Erreur pendant le nettoyage:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

cleanup();
