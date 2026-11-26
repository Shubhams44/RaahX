import express from 'express';
import {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  updateCompanyApproval,
  deleteCompany,
  getMyCompanyProfile,
  updateMyCompanyProfile,
  uploadCompanyLogo
} from '../controllers/companyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import { uploadLogo } from '../middleware/uploadMiddleware.js';
import {
  adminCreateCompanySchema,
  updateCompanySchema,
  companyApprovalSchema
} from '../validators/adminValidator.js';

const router = express.Router();

router.use(protect);

router.get('/me', authorizeRoles('company'), getMyCompanyProfile);
router.put('/me', authorizeRoles('company'), validateRequest(updateCompanySchema), updateMyCompanyProfile);
router.post('/me/logo', authorizeRoles('company'), uploadLogo.single('logo'), uploadCompanyLogo);

router.get('/', authorizeRoles('admin', 'student', 'faculty'), getCompanies);
router.post('/', authorizeRoles('admin'), validateRequest(adminCreateCompanySchema), createCompany);
router.get('/:id', authorizeRoles('admin', 'student', 'faculty', 'company'), getCompanyById);
router.put('/:id', authorizeRoles('admin', 'company'), validateRequest(updateCompanySchema), updateCompany);
router.patch(
  '/:id/approval',
  authorizeRoles('admin'),
  validateRequest(companyApprovalSchema),
  updateCompanyApproval
);
router.delete('/:id', authorizeRoles('admin'), deleteCompany);

export default router;

