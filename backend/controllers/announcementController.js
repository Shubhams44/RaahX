import { Announcement, User, Student, Faculty } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createBulkNotifications } from '../services/notificationService.js';

/**
 * GET /api/announcements
 * Admin sees all announcements; non-admins see active announcements matching their role/department.
 */
const getAnnouncements = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, ['createdAt', 'priority']);
  const filter = {};

  if (req.user.role !== 'admin') {
    filter.isActive = true;
    filter.$and = [
      { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
      { targetRoles: { $in: ['all', req.user.role] } }
    ];

    if (req.user.role === 'student') {
      const student = await Student.findOne({ userId: req.user._id }).select('academicDetails.department');
      if (student?.academicDetails?.department) {
        filter.$and.push({
          $or: [
            { targetDepartments: { $size: 0 } },
            { targetDepartments: student.academicDetails.department }
          ]
        });
      }
    }
  }

  const [announcements, total] = await Promise.all([
    Announcement.find(filter)
      .populate('createdBy', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Announcement.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    message: 'Announcements fetched',
    data: announcements,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * POST /api/announcements
 */
const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, content, targetRoles, targetDepartments, priority, expiresAt, isActive } = req.body;

  const announcement = await Announcement.create({
    createdBy: req.user._id,
    title,
    content,
    targetRoles,
    targetDepartments,
    priority,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    isActive
  });

  // Notify targeted active users in MongoDB
  if (isActive) {
    let recipientIds = [];
    const includesAll = targetRoles.includes('all');
    const hasDeptFilter = Array.isArray(targetDepartments) && targetDepartments.length > 0;

    if (!hasDeptFilter) {
      const userQuery = { isActive: true };
      if (!includesAll) {
        userQuery.role = { $in: targetRoles };
      } else {
        userQuery.role = { $ne: 'admin' };
      }
      const users = await User.find(userQuery).select('_id');
      recipientIds = users.map((u) => u._id);
    } else {
      if (includesAll || targetRoles.includes('student')) {
        const students = await Student.find({
          'academicDetails.department': { $in: targetDepartments }
        }).select('userId');
        recipientIds.push(...students.map((s) => s.userId));
      }
      if (includesAll || targetRoles.includes('faculty')) {
        const facultyMembers = await Faculty.find({
          department: { $in: targetDepartments }
        }).select('userId');
        recipientIds.push(...facultyMembers.map((f) => f.userId));
      }
    }

    await createBulkNotifications(recipientIds, {
      title: `Announcement: ${title}`,
      message: content.slice(0, 220),
      type: 'announcement',
      relatedEntity: { model: 'Announcement', id: announcement._id }
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Announcement published successfully',
    data: announcement
  });
});

/**
 * PUT /api/announcements/:id
 */
const updateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        ...req.body,
        ...(req.body.expiresAt !== undefined
          ? { expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null }
          : {})
      }
    },
    { new: true, runValidators: true }
  );

  if (!announcement) {
    throw new ApiError(404, 'Announcement not found.');
  }

  return sendSuccess(res, {
    message: 'Announcement updated successfully',
    data: announcement
  });
});

/**
 * DELETE /api/announcements/:id
 */
const deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findByIdAndDelete(req.params.id);
  if (!announcement) {
    throw new ApiError(404, 'Announcement not found.');
  }

  return sendSuccess(res, {
    message: 'Announcement deleted successfully'
  });
});

export {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement
};

