import express from 'express';
import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement
} from '../controllers/announcementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import { announcementSchema } from '../validators/adminValidator.js';

const router = express.Router();

router.use(protect);

router.get('/', getAnnouncements);
router.post('/', authorizeRoles('admin'), validateRequest(announcementSchema), createAnnouncement);
router.put('/:id', authorizeRoles('admin'), validateRequest(announcementSchema.partial()), updateAnnouncement);
router.delete('/:id', authorizeRoles('admin'), deleteAnnouncement);

export default router;

