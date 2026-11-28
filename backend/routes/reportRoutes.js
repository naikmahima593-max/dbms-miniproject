import express from 'express';
import {
  getViewsData,
  getJoinsComparison,
  getAggregatesDemo,
  getSubqueriesDemo,
  getTriggersAndAuditData,
} from '../controllers/reportController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/views', getViewsData);
router.get('/joins', getJoinsComparison);
router.get('/aggregates', getAggregatesDemo);
router.get('/subqueries', getSubqueriesDemo);
router.get('/triggers', getTriggersAndAuditData);

export default router;
