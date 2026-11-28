import express from 'express';
import {
  getAllPlans,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
} from '../controllers/planController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllPlans);
router.get('/:id', getPlanById);
router.post('/', requireAdmin, createPlan);
router.put('/:id', requireAdmin, updatePlan);
router.delete('/:id', requireAdmin, deletePlan);

export default router;
