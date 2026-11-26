import express from 'express';
import { z } from 'zod';
import {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  getApplications,
  getApplicationById,
  updateApplicationStatus
} from '../controllers/applicationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import { updateApplicationStatusSchema } from '../validators/jobValidator.js';

const applyJobSchema = z.object({
  jobId: z.string().min(10, 'Valid jobId is required'),
  coverNote: z.string().trim().max(1000).optional().default('')
});

const router = express.Router();

router.use(protect);

router.post('/', authorizeRoles('student'), validateRequest(applyJobSchema), applyForJob);
router.get('/my', authorizeRoles('student'), getMyApplications);
router.patch('/:id/withdraw', authorizeRoles('student'), withdrawApplication);

router.get('/', authorizeRoles('admin', 'company'), getApplications);
router.get('/:id', getApplicationById);
router.patch(
  '/:id/status',
  authorizeRoles('admin', 'company'),
  validateRequest(updateApplicationStatusSchema),
  updateApplicationStatus
);

export default router;

