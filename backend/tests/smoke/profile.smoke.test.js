import { jest } from '@jest/globals';
import request from 'supertest';

// Mocks
const mockUser = {
  id: 1,
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  bio: 'Initial bio',
  skills: [],
  languages: [],
  role: 'user',
  created_at: new Date(),
};

const mockUserWithSkills = {
  ...mockUser,
  firstName: 'Lilian',
  lastName: 'Développeur',
  skills: [
    { skill: { name: 'Node.js' } },
    { skill: { name: 'React' } },
    { skill: { name: 'PostgreSQL' } },
    { skill: { name: 'Python' } },
  ],
  languages: [
    { language: { name: 'Français' } },
  ],
};

jest.unstable_mockModule('../../src/repositories/userRepository.js', () => ({
  findByEmail: jest.fn().mockResolvedValue(mockUser),
  findById: jest.fn().mockResolvedValue(mockUser),
  findByIdWithSkills: jest.fn().mockResolvedValue(mockUserWithSkills),
  createUser: jest.fn().mockResolvedValue(mockUser),
  emailExists: jest.fn().mockResolvedValue(false),
  updateProfile: jest.fn().mockResolvedValue(mockUserWithSkills),
  updateProfileEmbedding: jest.fn().mockResolvedValue(true),
  deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
}));

jest.unstable_mockModule('../../src/services/embeddingClient.js', () => ({
  embed: jest.fn().mockResolvedValue(new Array(384).fill(0.1)),
}));

jest.unstable_mockModule('bcrypt', () => ({
  default: {
    hash: jest.fn().mockResolvedValue('hashed_password'),
    compare: jest.fn().mockResolvedValue(true),
  },
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn().mockResolvedValue(true),
}));

// Import app after mocks
const { default: app } = await import('../../src/app.js');

describe('Profile Smoke Test', () => {
  const testUser = {
    email: 'test@example.com',
    password: 'Password123!',
    firstName: 'Test',
    lastName: 'User'
  };

  test('Full Profile Flow: Register -> GET Profile -> PUT Profile -> GET Profile', async () => {
    // 1. Inscription
    const regRes = await request(app)
      .post('/api/auth/register')
      .send(testUser);
    
    expect([201, 400, 409]).toContain(regRes.status);
    const cookie = regRes.headers['set-cookie'];
    expect(cookie).toBeDefined();

    // 2. Récupération du profil (Initial)
    const getRes = await request(app)
      .get('/api/users/me')
      .set('Cookie', cookie);
    
    expect(getRes.status).toBe(200);

    // 3. Mise à jour du profil
    const updateData = {
      firstName: 'Lilian',
      lastName: 'Développeur',
      bio: 'Développeur Fullstack passionné par Node.js et l\'IA.',
      skills: ['Node.js', 'React', 'PostgreSQL', 'Python']
    };

    const putRes = await request(app)
      .put('/api/users')
      .set('Cookie', cookie)
      .send(updateData);

    expect(putRes.status).toBe(200);

    // 4. Vérification finale
    const finalRes = await request(app)
      .get('/api/users/me')
      .set('Cookie', cookie);
    
    expect(finalRes.status).toBe(200);
  });
});
