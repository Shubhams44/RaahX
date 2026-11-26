import express from 'express';
import {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  verifyStudent,
  deleteStudent,
  getMyStudentProfile,
  updateMyStudentProfile,
  uploadStudentResume,
  downloadMyResume,
  downloadStudentResumeForStaff,
  analyzeMyResume
} from '../controllers/studentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import { uploadResume } from '../middleware/uploadMiddleware.js';
import {
  adminCreateStudentSchema,
  adminUpdateStudentSchema
} from '../validators/adminValidator.js';
import { studentSelfUpdateSchema } from '../validators/studentValidator.js';

const router = express.Router();

router.use(protect);

// Student self-service routes (placed before /:id so "me" and "upload-resume" match first)
router.get('/me', authorizeRoles('student'), getMyStudentProfile);
router.put(
  '/me',
  authorizeRoles('student'),
  validateRequest(studentSelfUpdateSchema),
  updateMyStudentProfile
);
router.post(
  '/upload-resume',
  authorizeRoles('student'),
  uploadResume.single('resume'),
  uploadStudentResume
);
router.post('/me/analyze-resume', authorizeRoles('student'), analyzeMyResume);
router.get('/me/resume/download', authorizeRoles('student'), downloadMyResume);

// Admin & Faculty management routes
router.get('/', authorizeRoles('admin', 'faculty'), getStudents);
router.post('/', authorizeRoles('admin'), validateRequest(adminCreateStudentSchema), createStudent);
router.get('/:id', authorizeRoles('admin', 'faculty', 'student'), getStudentById);
router.get('/:id/resume', authorizeRoles('admin', 'faculty', 'company', 'student'), downloadStudentResumeForStaff);
router.put('/:id', authorizeRoles('admin'), validateRequest(adminUpdateStudentSchema), updateStudent);
router.patch('/:id/verify', authorizeRoles('admin'), verifyStudent);
router.delete('/:id', authorizeRoles('admin'), deleteStudent);

export default router;

