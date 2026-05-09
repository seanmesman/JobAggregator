import { jest } from '@jest/globals';

jest.unstable_mockModule('../../src/db/index.js', () => ({
  prisma: {
    user: {
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    $disconnect: jest.fn(),
  },
}));

const { prisma } = await import('../../src/db/index.js');

describe('Cleanup Utility', () => {
  test('should clean up test users', async () => {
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

      console.log(`✅ ${userDelete.count} utilisateurs de test supprimés.`);
    } catch (error) {
      console.warn('⚠️ Erreur pendant le nettoyage (peut-être pas de DB):', error.message);
    } finally {
      await prisma.$disconnect();
    }
  });
});
