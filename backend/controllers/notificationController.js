import { Notification } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';

/**
 * GET /api/notifications
 */
const getMyNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipientId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit),
    Notification.countDocuments({ recipientId: req.user._id, isRead: false })
  ]);

  return sendSuccess(res, {
    message: 'Notifications fetched',
    data: notifications,
    meta: { unreadCount }
  });
});

/**
 * PATCH /api/notifications/:id/read
 */
const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipientId: req.user._id },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  return sendSuccess(res, {
    message: 'Notification marked as read',
    data: notification
  });
});

/**
 * PATCH /api/notifications/read-all
 */
const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientId: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return sendSuccess(res, {
    message: 'All notifications marked as read'
  });
});

export { getMyNotifications, markNotificationRead, markAllNotificationsRead };

