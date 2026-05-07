import { jest } from '@jest/globals';

// Mocks
const mockFetchAllOffers = jest.fn();
const mockEmbed = jest.fn();
const mockUpsertOffer = jest.fn();
const mockGetKnownExternalIds = jest.fn();

// The paths here must match EXACTLY how they are imported in ingestionService.js
// ingestionService.js imports:
// import { fetchAllOffers } from './welovedevsClient.js';
// import { embed } from './embeddingClient.js';
// import { normalizeOffer, buildEmbeddingText } from './normalize.js';
// import * as offerRepo from '../repositories/offerRepository.js';

jest.unstable_mockModule('../../src/services/WeLoveDevsClient.js', () => ({
  fetchAllOffers: mockFetchAllOffers,
}));
jest.unstable_mockModule('../../src/services/embeddingClient.js', () => ({
  embed: mockEmbed,
}));
jest.unstable_mockModule('../../src/repositories/offerRepository.js', () => ({
  upsertOffer: mockUpsertOffer,
  getKnownExternalIds: mockGetKnownExternalIds,
}));

// Import after mocks
const { runIngestion, processSingleOffer } = await import('../../src/services/ingestionService.js');

describe('ingestionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('processSingleOffer', () => {
    test('devrait insérer une nouvelle offre avec embedding', async () => {
      const raw = { id: 'new-1', title: 'New Job', status: 'JOB_PUBLISHED' };
      const knownIds = new Set();
      mockEmbed.mockResolvedValue([0.1, 0.2, 0.3]);
      mockUpsertOffer.mockResolvedValue();

      const result = await processSingleOffer(raw, knownIds, true);

      expect(result).toBe('inserted');
      expect(mockEmbed).toHaveBeenCalled();
      expect(mockUpsertOffer).toHaveBeenCalled();
      expect(knownIds.has('new-1')).toBe(true);
    });

    test('devrait mettre à jour une offre existante sans recalculer l\'embedding', async () => {
      const raw = { id: 'old-1', title: 'Updated Job', status: 'JOB_PUBLISHED' };
      const knownIds = new Set(['old-1']);
      mockUpsertOffer.mockResolvedValue();

      const result = await processSingleOffer(raw, knownIds, true);

      expect(result).toBe('updated');
      expect(mockEmbed).not.toHaveBeenCalled();
      expect(mockUpsertOffer).toHaveBeenCalled();
    });

    test('devrait skipper une offre invalide', async () => {
      const raw = { id: 'inv-1', status: 'JOB_CLOSED' };
      const knownIds = new Set();

      const result = await processSingleOffer(raw, knownIds, true);

      expect(result).toBe('skipped');
      expect(mockUpsertOffer).not.toHaveBeenCalled();
    });

    test('devrait gérer l\'échec d\'embedding sans bloquer l\'insertion', async () => {
      const raw = { id: 'fail-emb', title: 'Job', status: 'JOB_PUBLISHED' };
      const knownIds = new Set();
      mockEmbed.mockRejectedValue(new Error('Embedding failed'));
      mockUpsertOffer.mockResolvedValue();

      const result = await processSingleOffer(raw, knownIds, true);

      expect(result).toBe('inserted');
      expect(mockUpsertOffer).toHaveBeenCalled();
    });
  });

  describe('runIngestion', () => {
    test('devrait traiter toutes les offres streamées', async () => {
      const mockOffers = [
        { id: '1', title: 'Job 1', status: 'JOB_PUBLISHED' },
        { id: '2', title: 'Job 2', status: 'JOB_PUBLISHED' },
      ];

      async function* mockGenerator() {
        for (const offer of mockOffers) {
          yield offer;
        }
      }

      mockFetchAllOffers.mockReturnValue(mockGenerator());
      mockGetKnownExternalIds.mockResolvedValue(new Set(['1']));
      mockUpsertOffer.mockResolvedValue();

      const stats = await runIngestion({ withEmbedding: false });

      expect(stats.total).toBe(2);
      expect(stats.inserted).toBe(1); // Job 2
      expect(stats.updated).toBe(1);  // Job 1
      expect(mockUpsertOffer).toHaveBeenCalledTimes(2);
    });
  });
});