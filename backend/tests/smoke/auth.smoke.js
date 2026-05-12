import { jest } from '@jest/globals';
import request from 'supertest';

// Mocks
const mockUser = {
  id: 1,
  email: 'auth-test@example.com',
  password: 'hashed_password',
  firstName: 'Test',
  lastName: 'User',
  role: 'user',
  skills: [],
  languages: [],
  created_at: new Date(),
};

jest.unstable_mockModule('../../src/repositories/userRepository.js', () => ({
  findByEmail: jest.fn().mockResolvedValue(mockUser),
  findById: jest.fn().mockResolvedValue(mockUser),
  findByIdWithSkills: jest.fn().mockResolvedValue(mockUser),
  createUser: jest.fn().mockResolvedValue(mockUser),
  emailExists: jest.fn().mockResolvedValue(false),
  deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
}));

jest.unstable_mockModule('bcrypt', () => ({
  default: {
    hash: jest.fn().mockResolvedValue('hashed_password'),
    compare: jest.fn().mockResolvedValue(true),
  },
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn().mockResolvedValue(true),
}));

// On doit importer app APRÈS avoir mocké les modules
const { default: app } = await import('../../src/app.js');

describe('Auth Smoke Test', () => {
  const testUser = {
    email: 'auth-test@example.com',
    password: 'Password123!'
  };

  test('Full Auth Flow: Register -> Login -> Me', async () => {
    // 1. Inscription
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ ...testUser, firstName: 'Test', lastName: 'User' });
    
    expect(regRes.status).toBe(201);
    
    // 2. Connexion
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send(testUser);
    
    expect(loginRes.status).toBe(200);
    const loginCookie = loginRes.headers['set-cookie'];
    expect(loginCookie).toBeDefined();

    // 3. Vérification de la session (Me)
    const meRes = await request(app)
      .get('/api/users/me')
      .set('Cookie', loginCookie);
    
    expect(meRes.status).toBe(200);
    expect(meRes.body.email).toBe(testUser.email);
  });
});
