import express from 'express';
import {
  getViewsData,
  getJoinsComparison,
  getAggregatesDemo,
  getSubqueriesDemo,
  getTriggersAndAuditData,
  generateCustomReport,
} from '../controllers/reportController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/views', getViewsData);
router.get('/joins', getJoinsComparison);
router.get('/aggregates', getAggregatesDemo);
router.get('/subqueries', getSubqueriesDemo);
router.get('/triggers', getTriggersAndAuditData);
router.get('/generate', generateCustomReport);

export default router;
