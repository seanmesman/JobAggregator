import { jest } from '@jest/globals';
import request from 'supertest';

const mockUserId = 1;
const mockProfileEmbedding = [0.1, 0.2, 0.3];

const mockOfferRepo = {
  getOffersByScore: jest.fn(),
  getOffersByDate: jest.fn(),
  countActiveOffers: jest.fn(),
  findOfferByIdWithScore: jest.fn(),
  findOfferById: jest.fn(),
};

const mockDb = {
  prisma: {
    $queryRaw: jest.fn(),
    user: {
      findUnique: jest.fn(),
    },
  },
};

jest.unstable_mockModule('../../src/repositories/offerRepository.js', () => mockOfferRepo);
jest.unstable_mockModule('../../src/db/index.js', () => mockDb);
jest.unstable_mockModule('jsonwebtoken', () => ({
  default: {
    verify: jest.fn().mockReturnValue({
      id: mockUserId,
      email: 'offer-test@example.com',
      role: 'user',
    }),
  },
  verify: jest.fn().mockReturnValue({
    id: mockUserId,
    email: 'offer-test@example.com',
    role: 'user',
  }),
}));

const { default: app } = await import('../../src/app.js');

describe('Offer Smoke Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return paginated offers using score when profile_embedding exists', async () => {
    mockDb.prisma.$queryRaw.mockResolvedValue([{ profile_embedding: mockProfileEmbedding }]);
    mockOfferRepo.getOffersByScore.mockResolvedValue([
      { id: 1, title: 'Dev React', company: 'TechCorp', score: 0.92 },
    ]);
    mockOfferRepo.countActiveOffers.mockResolvedValue(1);

    const res = await request(app)
      .get('/api/offers?page=1')
      .set('Cookie', 'token=test-token');

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
    expect(res.body.totalCount).toBe(1);
    expect(res.body.data).toEqual([
      { id: 1, title: 'Dev React', company: 'TechCorp', score: 0.92 },
    ]);
    expect(mockOfferRepo.getOffersByScore).toHaveBeenCalledWith(mockProfileEmbedding, 0, 50);
  });

  it('should return offer detail with score when profile_embedding exists', async () => {
    const mockOffer = {
      id: 123,
      title: 'Back-end Node Developer',
      company: 'API Labs',
      score: 0.88,
    };

    mockDb.prisma.$queryRaw.mockResolvedValue([{ profile_embedding: mockProfileEmbedding }]);
    mockOfferRepo.findOfferByIdWithScore.mockResolvedValue(mockOffer);

    const res = await request(app)
      .get('/api/offers/123')
      .set('Cookie', 'token=test-token');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(mockOffer);
    expect(mockOfferRepo.findOfferByIdWithScore).toHaveBeenCalledWith(123, mockProfileEmbedding);
  });
});
