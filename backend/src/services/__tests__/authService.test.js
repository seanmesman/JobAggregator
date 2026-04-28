import { jest } from '@jest/globals';

const mockRepo = {
  emailExists: jest.fn(),
  createUser: jest.fn(),
  findByEmail: jest.fn(),
  findById: jest.fn(),
};

jest.unstable_mockModule('../../repositories/userRepository.js', () => mockRepo);

const { register, login, getMe } = await import('../authService.js');

// ─── register ───────────────────────────────────────────────────────────────
describe('register()', () => {
  beforeEach(() => jest.clearAllMocks());

  test(`cree un utilisateur et retourne un token si l'email n'existe pas`, async () => {
    process.env.JWT_SECRET = 'test-secret';
    mockRepo.emailExists.mockResolvedValue(false);
    mockRepo.createUser.mockResolvedValue({
      id: 'uuid-1', email: 'test@example.com', role: 'user', created_at: new Date(),
    });

    const result = await register('test@example.com', 'password123');

    expect(result.user.email).toBe('test@example.com');
    expect(result.token).toBeDefined();
    expect(mockRepo.createUser).toHaveBeenCalledTimes(1);
    const [, hashedPw] = mockRepo.createUser.mock.calls[0];
    expect(hashedPw).not.toBe('password123');
    expect(hashedPw).toMatch(/^\$2b\$/);
  });

  test('leve une erreur 409 si email deja utilise', async () => {
    mockRepo.emailExists.mockResolvedValue(true);

    await expect(register('taken@example.com', 'password123'))
      .rejects.toMatchObject({ statusCode: 409 });

    expect(mockRepo.createUser).not.toHaveBeenCalled();
  });
});

// ─── login ──────────────────────────────────────────────────────────────────
describe('login()', () => {
  beforeEach(() => jest.clearAllMocks());

  test('retourne user + token si les identifiants sont corrects', async () => {
    process.env.JWT_SECRET = 'test-secret';
    const bcrypt = await import('bcrypt');
    const hash = await bcrypt.hash('correctpassword', 10);

    mockRepo.findByEmail.mockResolvedValue({
      id: 'uuid-1', email: 'user@example.com', password: hash, role: 'user',
    });

    const result = await login('user@example.com', 'correctpassword');
    expect(result.user.email).toBe('user@example.com');
    expect(result.user.password).toBeUndefined();
    expect(result.token).toBeDefined();
  });

  test('leve une erreur 401 si mot de passe incorrect', async () => {
    const bcrypt = await import('bcrypt');
    const hash = await bcrypt.hash('realpassword', 10);
    mockRepo.findByEmail.mockResolvedValue({
      id: 'uuid-1', email: 'user@example.com', password: hash, role: 'user',
    });

    await expect(login('user@example.com', 'wrongpassword'))
      .rejects.toMatchObject({ statusCode: 401 });
  });

  test(`leve une erreur 401 si l'email n'existe pas`, async () => {
    mockRepo.findByEmail.mockResolvedValue(null);

    await expect(login('ghost@example.com', 'anything'))
      .rejects.toMatchObject({ statusCode: 401 });
  });
});