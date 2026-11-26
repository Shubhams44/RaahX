import { Notification } from '../models/index.js';

const createNotification = async ({
  recipientId,
  title,
  message,
  type = 'system',
  relatedEntity = {}
}) => {
  if (!recipientId) return null;
  return Notification.create({
    recipientId,
    title,
    message,
    type,
    relatedEntity
  });
};

const createBulkNotifications = async (recipientIds = [], payload) => {
  const uniqueIds = [...new Set(recipientIds.map((id) => String(id)))].filter(Boolean);
  if (uniqueIds.length === 0) return [];

  const docs = uniqueIds.map((recipientId) => ({
    recipientId,
    title: payload.title,
    message: payload.message,
    type: payload.type || 'system',
    relatedEntity: payload.relatedEntity || {}
  }));

  return Notification.insertMany(docs, { ordered: false });
};

export { createNotification, createBulkNotifications };

