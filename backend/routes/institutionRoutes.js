import express from 'express';
import {
  updateInstitutionSchema,
  getInstitutionSettings,
  updateInstitutionSettings,
  uploadInstitutionLogo
} from '../controllers/institutionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import { uploadLogo } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getInstitutionSettings);
router.put(
  '/',
  protect,
  authorizeRoles('admin'),
  validateRequest(updateInstitutionSchema),
  updateInstitutionSettings
);
router.post(
  '/logo',
  protect,
  authorizeRoles('admin'),
  uploadLogo.single('logo'),
  uploadInstitutionLogo
);

export default router;

