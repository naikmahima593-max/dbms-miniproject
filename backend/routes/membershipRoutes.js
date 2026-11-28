import express from 'express';
import {
  getAllMemberships,
  getMembershipById,
  assignMembership,
  updateMembershipStatus,
  deleteMembership,
} from '../controllers/membershipController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllMemberships);
router.get('/:id', getMembershipById);
router.post('/', assignMembership);
router.put('/:id/status', requireAdmin, updateMembershipStatus);
router.delete('/:id', requireAdmin, deleteMembership);

export default router;
