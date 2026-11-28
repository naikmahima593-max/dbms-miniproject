import express from 'express';
import {
  getAllTrainers,
  getTrainerById,
  createTrainer,
  updateTrainer,
  deleteTrainer,
} from '../controllers/trainerController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllTrainers);
router.get('/:id', getTrainerById);
router.post('/', requireAdmin, createTrainer);
router.put('/:id', requireAdmin, updateTrainer);
router.delete('/:id', requireAdmin, deleteTrainer);

export default router;
