import { jest } from '@jest/globals';

// Prepare mock functions
const mockGetKnownExternalIds = jest.fn();
const mockUpsertOffer = jest.fn();
const mockEmbed = jest.fn();

// Apply ESM unstable mocks before importing the controller
jest.unstable_mockModule('../../src/repositories/offerRepository.js', () => ({
    getKnownExternalIds: mockGetKnownExternalIds,
    upsertOffer: mockUpsertOffer,
}));
jest.unstable_mockModule('../../src/services/embeddingClient.js', () => ({
    embed: mockEmbed,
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
        mockEmbed.mockResolvedValue([0.1, 0.2, 0.3]);

        const req = makeReqWithBuffer(csv);
        const res = makeRes();

        await importOffersCSV(req, res);

        expect(mockUpsertOffer).toHaveBeenCalledTimes(1);
        const [offerArg, embeddingArg] = mockUpsertOffer.mock.calls[0];

        expect(offerArg.external_id).toBe('CO-TEST-0001');
        expect(offerArg.title).toBe('Test Title');
        expect(offerArg.company).toBe('TestCo');
        expect(offerArg.location).toBe('Paris');
        expect(offerArg.contract_type).toBe('CDI');
        expect(offerArg.salary_max).toBe(2500);
        expect(offerArg.published_at).toBeInstanceOf(Date);
        expect(offerArg.source).toBe('csv-offres');

        expect(embeddingArg).toEqual([0.1, 0.2, 0.3]);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ inserted: 1 }));
    });

    it('ignore les lignes sans ref ou intitule_poste', async () => {
        const csv =
            `ref;intitule_poste;enseigne;ville;code_postal;type_contrat;salaire_mensuel_net;date_debut;avantages_resume;description_courte\n` +
            `;NoRef;TestCo;Paris;75001;CDI;2500;2026-05-01;Avantage;Desc`;

        mockGetKnownExternalIds.mockResolvedValue(new Set());
        const req = makeReqWithBuffer(csv);
        const res = makeRes();

        await importOffersCSV(req, res);

        expect(mockUpsertOffer).toHaveBeenCalledTimes(0);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ inserted: 0 }));
    });
});
