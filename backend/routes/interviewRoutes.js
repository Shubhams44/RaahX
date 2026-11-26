import express from 'express';
import {
  scheduleInterview,
  getInterviews,
  getMyInterviews,
  updateInterview,
  deleteInterview
} from '../controllers/interviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  createInterviewSchema,
  updateInterviewSchema
} from '../validators/interviewValidator.js';

const router = express.Router();

router.use(protect);

router.get('/my', authorizeRoles('student'), getMyInterviews);
router.post(
  '/',
  authorizeRoles('admin', 'company'),
  validateRequest(createInterviewSchema),
  scheduleInterview
);
router.get('/', authorizeRoles('admin', 'company'), getInterviews);
router.put(
  '/:id',
  authorizeRoles('admin', 'company'),
  validateRequest(updateInterviewSchema),
  updateInterview
);
router.delete('/:id', authorizeRoles('admin', 'company'), deleteInterview);

export default router;

