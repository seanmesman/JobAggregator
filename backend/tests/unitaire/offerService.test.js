import { jest } from '@jest/globals';

const mockOfferRepo = {
  getOffersByScore: jest.fn(),
  getOffersByDate: jest.fn(),
  countActiveOffers: jest.fn(),
  findOfferByIdWithScore: jest.fn(),
  findOfferById: jest.fn(),
};

const mockDb = {
  prisma: {
    user: {
      findUnique: jest.fn(),
    },
  },
};

jest.unstable_mockModule('../../src/repositories/offerRepository.js', () => mockOfferRepo);
jest.unstable_mockModule('../../src/db/index.js', () => mockDb);

const { listOffers, getOfferById } = await import('../../src/services/offerService.js');

describe('OfferService', () => {
  const mockUserId = 1;
  const mockProfileEmbedding = [0.1, 0.2, 0.3];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('listOffers', () => {
    it('should use score query when profile_embedding exists', async () => {
      mockDb.prisma.user.findUnique.mockResolvedValue({ profile_embedding: mockProfileEmbedding });
      mockOfferRepo.getOffersByScore.mockResolvedValue([{ id: 1, title: 'Dev React', score: 0.92 }]);
      mockOfferRepo.countActiveOffers.mockResolvedValue(1);

      const result = await listOffers(mockUserId, { page: 1 });

      expect(result).toEqual({
        data: [{ id: 1, title: 'Dev React', score: 0.92 }],
        page: 1,
        totalCount: 1,
      });
      expect(mockOfferRepo.getOffersByScore).toHaveBeenCalledWith(mockProfileEmbedding, 0, 50);
      expect(mockOfferRepo.countActiveOffers).toHaveBeenCalled();
    });

    it('should use date query when profile_embedding is missing', async () => {
      mockDb.prisma.user.findUnique.mockResolvedValue({ profile_embedding: null });
      mockOfferRepo.getOffersByDate.mockResolvedValue([{ id: 2, title: 'Dev Node' }]);
      mockOfferRepo.countActiveOffers.mockResolvedValue(5);

      const result = await listOffers(mockUserId, { page: 2 });

      expect(result).toEqual({
        data: [{ id: 2, title: 'Dev Node' }],
        page: 2,
        totalCount: 5,
      });
      expect(mockOfferRepo.getOffersByDate).toHaveBeenCalledWith(50, 50);
      expect(mockOfferRepo.countActiveOffers).toHaveBeenCalled();
    });
  });

  describe('getOfferById', () => {
    it('should return score detail when profile_embedding exists', async () => {
      mockDb.prisma.user.findUnique.mockResolvedValue({ profile_embedding: mockProfileEmbedding });
      const offerDetail = { id: 123, title: 'Dev Node', score: 0.85 };
      mockOfferRepo.findOfferByIdWithScore.mockResolvedValue(offerDetail);

      const result = await getOfferById(mockUserId, 123);

      expect(result).toEqual(offerDetail);
      expect(mockOfferRepo.findOfferByIdWithScore).toHaveBeenCalledWith(123, mockProfileEmbedding);
    });

    it('should return detail without score when profile_embedding is missing', async () => {
      mockDb.prisma.user.findUnique.mockResolvedValue({ profile_embedding: null });
      const offerDetail = { id: 123, title: 'Dev Node' };
      mockOfferRepo.findOfferById.mockResolvedValue(offerDetail);

      const result = await getOfferById(mockUserId, 123);

      expect(result).toEqual(offerDetail);
      expect(mockOfferRepo.findOfferById).toHaveBeenCalledWith(123);
    });
  });
});
