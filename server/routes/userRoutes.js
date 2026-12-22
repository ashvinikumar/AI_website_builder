import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { getPlans, purchaseCredits, verifyPurchase, getTransactions } from '../controllers/userController.js';

const router = Router();

router.get('/plans', getPlans);
router.get('/transactions', protect, getTransactions);
router.post('/purchase', protect, purchaseCredits);
router.post('/purchase/verify', protect, verifyPurchase);

export default router;
