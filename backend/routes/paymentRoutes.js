import express from 'express';
import {
  getAllPayments,
  getPaymentById,
  recordPayment,
  getPaymentStats,
} from '../controllers/paymentController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllPayments);
router.get('/stats', getPaymentStats);
router.get('/:id', getPaymentById);
router.post('/', requireAdmin, recordPayment);

export default router;
