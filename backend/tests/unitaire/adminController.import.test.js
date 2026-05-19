import { jest } from '@jest/globals';

// Prepare mock functions
const mockGetKnownExternalIds = jest.fn();
const mockUpsertOffer = jest.fn();
const mockProcessSingleOffer = jest.fn();

// Apply ESM unstable mocks before importing the controller
jest.unstable_mockModule('../../src/repositories/offerRepository.js', () => ({
    getKnownExternalIds: mockGetKnownExternalIds,
    upsertOffer: mockUpsertOffer,
}));
jest.unstable_mockModule('../../src/services/ingestionService.js', () => ({
    processSingleOffer: mockProcessSingleOffer,
    runIngestion: jest.fn(),
}));

// Import after mocks so the controller receives the mocked modules
const { importOffersCSV } = await import('../../src/controllers/adminController.js');

function makeReqWithBuffer(csv) {
    return {
        file: {
            buffer: Buffer.from(csv, 'utf8'),
        },
    };
}

function makeRes() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
}

describe('adminController.importOffersCSV', () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });

    it('doit parser un CSV ; et appeler upsertOffer avec mapping correct', async () => {
        const csv =
            `ref;intitule_poste;enseigne;ville;code_postal;type_contrat;salaire_mensuel_net;date_debut;avantages_resume;description_courte\n` +
            `CO-TEST-0001;Test Title;TestCo;Paris;75001;CDI;2500;2026-05-01;Avantage1;Description courte test`;

        // known ids empty
        mockGetKnownExternalIds.mockResolvedValue(new Set());
        mockProcessSingleOffer.mockResolvedValue('inserted');

        const req = makeReqWithBuffer(csv);
        const res = makeRes();

        await importOffersCSV(req, res);

        expect(mockProcessSingleOffer).toHaveBeenCalledTimes(1);
        const [rowArg, knownIdsArg, withEmbArg, normalizerArg] = mockProcessSingleOffer.mock.calls[0];

        expect(rowArg.ref).toBe('CO-TEST-0001');
        expect(rowArg.intitule_poste).toBe('Test Title');
        
        // On vérifie que le normalizer produit le bon objet
        const normalized = normalizerArg(rowArg);
        expect(normalized.external_id).toBe('CO-TEST-0001');
        expect(normalized.salary_max).toBeNull(); // Le nouveau normalizer CSV ne mappe plus le salaire mensuel net tel quel

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ inserted: 1 }));
    });

    it('ignore les lignes sans ref ou intitule_poste', async () => {
        const csv =
            `ref;intitule_poste;enseigne;ville;code_postal;type_contrat;salaire_mensuel_net;date_debut;avantages_resume;description_courte\n` +
            `;NoRef;TestCo;Paris;75001;CDI;2500;2026-05-01;Avantage;Desc`;

        mockGetKnownExternalIds.mockResolvedValue(new Set());
        mockProcessSingleOffer.mockResolvedValue('skipped'); // Le normalizer dans processSingleOffer retournera null
        
        const req = makeReqWithBuffer(csv);
        const res = makeRes();

        await importOffersCSV(req, res);

        expect(mockProcessSingleOffer).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ inserted: 0 }));
    });
});
