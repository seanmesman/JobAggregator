import * as offerService from '../services/offerService.js';
import { listOffersQuerySchema } from '../schemas/offer.schemas.js';

export async function listOffers(req, res) {
    const parsed = listOffersQuerySchema.safeParse(req.query);

    if (!parsed.success) {
        return res.status(400).json({
            error: 'Paramètres invalides',
            details: parsed.error.flatten().fieldErrors,
        });
    }

    try {
        const result = await offerService.listOffers(req.user.id, parsed.data);

        return res.status(200).json({
            offers: result.offers,
            total: result.total,
        });
    } catch (err) {
        console.error('[GET /api/offers]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}

export async function getOfferById(req, res) {
    const offerId = Number(req.params.id);

    if (!Number.isInteger(offerId) || offerId <= 0) {
        return res.status(400).json({ error: "L'id doit être un nombre entier positif" });
    }

    try {
        const offer = await offerService.getOfferById(req.user.id, offerId);

        if (!offer) {
            return res.status(404).json({ error: 'Offre introuvable' });
        }

        return res.status(200).json(offer);
    } catch (err) {
        console.error('[GET /api/offers/:id]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
