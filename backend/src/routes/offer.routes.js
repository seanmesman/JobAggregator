import { Router } from 'express';
import * as offerController from '../controllers/offerController.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();

router.get('/', requireAuth, offerController.listOffers);
router.get('/:id', requireAuth, offerController.getOfferById);

export default router;

