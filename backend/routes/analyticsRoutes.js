import express from 'express';
import {
  getAdminAnalytics,
  getStudentAnalytics,
  getCompanyAnalytics,
  getFacultyAnalytics,
  exportPlacementReport
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/admin', authorizeRoles('admin'), getAdminAnalytics);
router.get('/export', authorizeRoles('admin'), exportPlacementReport);
router.get('/student', authorizeRoles('student'), getStudentAnalytics);
router.get('/company', authorizeRoles('company'), getCompanyAnalytics);
router.get('/faculty', authorizeRoles('faculty'), getFacultyAnalytics);

export default router;

