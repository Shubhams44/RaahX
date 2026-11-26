import express from 'express';
import {
  getJobs,
  getRecommendedJobs,
  getJobById,
  createJob,
  updateJob,
  updateJobApproval,
  deleteJob
} from '../controllers/jobController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  createJobSchema,
  updateJobSchema,
  jobApprovalSchema
} from '../validators/jobValidator.js';

const router = express.Router();

router.use(protect);

router.get('/', getJobs);
router.get('/recommended', authorizeRoles('student'), getRecommendedJobs);
router.post('/', authorizeRoles('company', 'admin'), validateRequest(createJobSchema), createJob);
router.get('/:id', getJobById);
router.put('/:id', authorizeRoles('company', 'admin'), validateRequest(updateJobSchema), updateJob);
router.patch(
  '/:id/approval',
  authorizeRoles('admin'),
  validateRequest(jobApprovalSchema),
  updateJobApproval
);
router.delete('/:id', authorizeRoles('company', 'admin'), deleteJob);

export default router;

