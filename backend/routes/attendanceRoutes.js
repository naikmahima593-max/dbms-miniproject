import express from 'express';
import {
  getAllAttendance,
  getTodayAttendance,
  getMonthlyAttendanceSummary,
  checkInMember,
  checkOutMember,
  deleteAttendance,
} from '../controllers/attendanceController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllAttendance);
router.get('/today', getTodayAttendance);
router.get('/monthly-summary', getMonthlyAttendanceSummary);
router.post('/check-in', checkInMember);
router.put('/check-out/:id', checkOutMember);
router.delete('/:id', deleteAttendance);

export default router;
