import express from 'express';
import { z } from 'zod';
import {
  getAssessmentCatalog,
  submitAssessmentAttempt,
  getMyAssessments
} from '../controllers/assessmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';

const attemptSchema = z.object({
  category: z.enum(['aptitude', 'technical', 'coding']),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOption: z.coerce.number().int().min(-1).max(10)
      })
    )
    .min(1, 'Submit at least one answer')
});

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('student'), getAssessmentCatalog);
router.get('/my', authorizeRoles('student'), getMyAssessments);
router.post('/attempt', authorizeRoles('student'), validateRequest(attemptSchema), submitAssessmentAttempt);

export default router;

