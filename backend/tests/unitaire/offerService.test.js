import { jest } from '@jest/globals';

const mockOfferRepo = {
  getOffers: jest.fn(),
  countActiveOffers: jest.fn(),
  findOfferById: jest.fn(),
  saveOfferForUser: jest.fn(),
  isSavedOffer: jest.fn(),
  unsaveOfferForUser: jest.fn(),
  getSavedOffersForUser: jest.fn(),
};

const mockDb = {
  prisma: {
    $queryRaw: jest.fn(),
  },
};

jest.unstable_mockModule('../../src/repositories/offerRepository.js', () => mockOfferRepo);
jest.unstable_mockModule('../../src/db/index.js', () => mockDb);

const { listOffers, getOfferById, saveOffer, unsaveOffer } = await import('../../src/services/offerService.js');

describe('OfferService', () => {
  const mockUserId = 1;
  const mockProfileEmbedding = [0.1, 0.2, 0.3];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('listOffers', () => {
    it('should call getOffers with profile embedding if present', async () => {
      mockDb.prisma.$queryRaw.mockResolvedValue([{ profile_embedding: JSON.stringify(mockProfileEmbedding) }]);
      mockOfferRepo.getOffers.mockResolvedValue([{ id: 1, title: 'Dev React', score: 0.92 }]);
      mockOfferRepo.countActiveOffers.mockResolvedValue(1);

      const result = await listOffers(mockUserId, { page: 1 });

      expect(result).toEqual({
        offers: [{ id: 1, title: 'Dev React', score: 0.92 }],
        total: 1,
      });
      expect(mockOfferRepo.getOffers).toHaveBeenCalledWith(0, 20, { page: 1 }, mockProfileEmbedding);
      expect(mockOfferRepo.countActiveOffers).toHaveBeenCalledWith({ page: 1 }, mockProfileEmbedding);
    });

    it('should call getOffers with null embedding if missing', async () => {
      mockDb.prisma.$queryRaw.mockResolvedValue([]);
      mockOfferRepo.getOffers.mockResolvedValue([{ id: 2, title: 'Dev Node' }]);
      mockOfferRepo.countActiveOffers.mockResolvedValue(5);

      const result = await listOffers(mockUserId, { page: 2 });

      expect(result).toEqual({
        offers: [{ id: 2, title: 'Dev Node' }],
        total: 5,
      });
      expect(mockOfferRepo.getOffers).toHaveBeenCalledWith(20, 20, { page: 2 }, null);
    });
  });

  describe('getOfferById', () => {
    it('should pass profile embedding to findOfferById', async () => {
      mockDb.prisma.$queryRaw.mockResolvedValue([{ profile_embedding: JSON.stringify(mockProfileEmbedding) }]);
      const offerDetail = { id: 123, title: 'Dev Node', score: 0.85 };
      mockOfferRepo.findOfferById.mockResolvedValue(offerDetail);

      const result = await getOfferById(mockUserId, 123);

      expect(result).toEqual(offerDetail);
      expect(mockOfferRepo.findOfferById).toHaveBeenCalledWith(123, mockProfileEmbedding);
    });
  });

  describe('saveOffer', () => {
    it('should throw error if offer not found', async () => {
      mockOfferRepo.findOfferById.mockResolvedValue(null);
      await expect(saveOffer(mockUserId, 999)).rejects.toThrow('Offer not found');
    });

    it('should throw error if already saved', async () => {
      mockOfferRepo.findOfferById.mockResolvedValue({ id: 999 });
      mockOfferRepo.isSavedOffer.mockResolvedValue({ user_id: mockUserId, offer_id: 999 });
      await expect(saveOffer(mockUserId, 999)).rejects.toThrow('Offer already saved');
    });

    it('should save if new', async () => {
      mockOfferRepo.findOfferById.mockResolvedValue({ id: 999 });
      mockOfferRepo.isSavedOffer.mockResolvedValue(null);
      mockOfferRepo.saveOfferForUser.mockResolvedValue({ user_id: mockUserId, offer_id: 999 });

      const result = await saveOffer(mockUserId, 999);
      expect(result).toEqual({ user_id: mockUserId, offer_id: 999 });
      expect(mockOfferRepo.saveOfferForUser).toHaveBeenCalledWith(mockUserId, 999);
    });
  });

  describe('unsaveOffer', () => {
    it('should throw if not found', async () => {
      mockOfferRepo.unsaveOfferForUser.mockResolvedValue(0);
      await expect(unsaveOffer(mockUserId, 999)).rejects.toThrow('Saved offer not found');
    });

    it('should delete if exists', async () => {
      mockOfferRepo.unsaveOfferForUser.mockResolvedValue(1);
      const result = await unsaveOffer(mockUserId, 999);
      expect(result).toBe(1);
    });
  });
});
