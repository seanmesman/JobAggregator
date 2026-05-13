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

export async function saveOffer(req, res) {
    try {
        const offerId = Number(req.params.id ?? req.body.offerId);
        const userId = req.user.id;

        if (!Number.isInteger(offerId) || offerId <= 0) {
            return res.status(400).json({ error: 'offerId must be a positive integer' });
        }

        const savedOffer = await offerService.saveOffer(userId, offerId);
        res.status(201).json({
            message: 'Offer saved successfully',
            data: savedOffer,
        });
    } catch (error) {
        if (error.message === 'Offer not found') {
            return res.status(404).json({ error: 'Offer not found' });
        }
        if (error.message === 'Offer already saved') {
            return res.status(409).json({ error: 'Offer already saved' });
        }
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

export async function unsaveOffer(req, res) {
    try {
        const offerId = Number(req.params.id);
        const userId = req.user.id;

        if (!Number.isInteger(offerId) || offerId <= 0) {
            return res.status(400).json({ error: 'offerId must be a positive integer' });
        }

        await offerService.unsaveOffer(userId, offerId);
        res.status(200).json({ message: 'Offer unsaved successfully' });
    } catch (error) {
        if (error.message === 'Saved offer not found') {
            return res.status(404).json({ error: 'Saved offer not found' });
        }
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

export async function getSavedOffers(req, res) {
    try {
        const offers = await offerService.getSavedOffers(req.user.id);
        return res.status(200).json({ offers });
    } catch (err) {
        console.error('[GET /api/offeers/saved]', err);
        return res.status(500).json({ erroer: 'Internal server error'});

    }
}