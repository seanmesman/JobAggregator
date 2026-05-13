import { Router } from 'express';
import * as offerController from '../controllers/offerController.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();

router.get('/', requireAuth, offerController.listOffers);
router.get('/:id', requireAuth, offerController.getOfferById);

router.get('/saved', requireAuth, offerController.getSavedOffers);
router.post('/:id/save', requireAuth, offerController.saveOffer);
router.post('/save', requireAuth, offerController.saveOffer);
router.delete('/:id/save', requireAuth, offerController.unsaveOffer);

export default router;
