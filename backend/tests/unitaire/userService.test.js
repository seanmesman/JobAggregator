import { jest } from '@jest/globals';

// Configuration des mocks
const mockUserRepo = {
    updateProfile: jest.fn(),
    updateProfileEmbedding: jest.fn(),
    findByIdWithSkills: jest.fn(),
};

const mockEmbeddingClient = {
    embed: jest.fn(),
};

// Mock ESM obligatoire avant l'import du service
jest.unstable_mockModule('../../src/repositories/userRepository.js', () => mockUserRepo);
jest.unstable_mockModule('../../src/services/embeddingClient.js', () => mockEmbeddingClient);

// Import dynamique du service après les mocks
const { updateFullProfile, getProfile } = await import('../../src/services/userService.js');

describe('UserService', () => {
    const mockUserId = 1;
    const mockUpdateData = {
        firstName: 'Lilian',
        lastName: 'Dev',
        bio: 'Test bio',
        skills: ['Node', 'React'],
    };

    const mockUserWithSkills = {
        id: mockUserId,
        firstName: 'Lilian',
        lastName: 'Dev',
        bio: 'Test bio',
        skills: [{ skill: { name: 'Node' } }, { skill: { name: 'React' } }],
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('updateFullProfile', () => {
        it("devrait mettre à jour le profil et appeler l'embedding", async () => {
            mockUserRepo.updateProfile.mockResolvedValue(mockUserWithSkills);
            mockUserRepo.findByIdWithSkills.mockResolvedValue(mockUserWithSkills);
            mockEmbeddingClient.embed.mockResolvedValue(new Array(384).fill(0.1));

            const result = await updateFullProfile(mockUserId, mockUpdateData);

            expect(mockUserRepo.updateProfile).toHaveBeenCalledWith(mockUserId, mockUpdateData);
            expect(mockEmbeddingClient.embed).toHaveBeenCalledWith(expect.stringContaining('Bio: Test bio'));
            expect(mockEmbeddingClient.embed).toHaveBeenCalledWith(expect.stringContaining('Compétences: Node, React'));
            expect(mockUserRepo.updateProfileEmbedding).toHaveBeenCalled();
            expect(result).toEqual(mockUserWithSkills);
        });

        it("devrait continuer même si l'embedding échoue", async () => {
            mockUserRepo.updateProfile.mockResolvedValue(mockUserWithSkills);
            mockUserRepo.findByIdWithSkills.mockResolvedValue(mockUserWithSkills);
            mockEmbeddingClient.embed.mockRejectedValue(new Error('IA Down'));

            const result = await updateFullProfile(mockUserId, mockUpdateData);

            expect(mockUserRepo.updateProfile).toHaveBeenCalled();
            expect(result).toEqual(mockUserWithSkills);
        });
    });

    describe('getProfile', () => {
        it("devrait retourner le profil si l'utilisateur existe", async () => {
            mockUserRepo.findByIdWithSkills.mockResolvedValue(mockUserWithSkills);

            const result = await getProfile(mockUserId);
            expect(result).toEqual(mockUserWithSkills);
        });

        it("devrait lancer une erreur 404 si l'utilisateur n'existe pas", async () => {
            mockUserRepo.findByIdWithSkills.mockResolvedValue(null);

            await expect(getProfile(mockUserId)).rejects.toThrow('Utilisateur introuvable');
        });
    });
});
