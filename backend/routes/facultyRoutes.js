import express from 'express';
import {
  getAllFaculty,
  createFaculty,
  assignStudentsToFaculty,
  getAssignedStudents,
  evaluateAssignedStudent
} from '../controllers/facultyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  createFacultySchema,
  assignStudentsSchema,
  evaluateStudentSchema
} from '../validators/facultyValidator.js';

const router = express.Router();

router.use(protect);

// Faculty self-scoped endpoints
router.get('/assigned-students', authorizeRoles('faculty'), getAssignedStudents);
router.patch(
  '/students/:id/evaluation',
  authorizeRoles('faculty'),
  validateRequest(evaluateStudentSchema),
  evaluateAssignedStudent
);

// Admin-only Faculty management endpoints
router.get('/', authorizeRoles('admin'), getAllFaculty);
router.post('/', authorizeRoles('admin'), validateRequest(createFacultySchema), createFaculty);
router.patch(
  '/:id/assign-students',
  authorizeRoles('admin'),
  validateRequest(assignStudentsSchema),
  assignStudentsToFaculty
);

export default router;

