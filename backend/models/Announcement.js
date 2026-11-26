import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator admin reference is required']
    },
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      maxlength: 200
    },
    content: {
      type: String,
      required: [true, 'Announcement content is required'],
      trim: true,
      maxlength: 5000
    },
    targetRoles: {
      type: [String],
      enum: ['all', 'student', 'company', 'faculty'],
      default: ['all']
    },
    targetDepartments: {
      type: [String],
      default: []
    },
    priority: {
      type: String,
      enum: ['normal', 'high', 'urgent'],
      default: 'normal'
    },
    expiresAt: {
      type: Date,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'announcements'
  }
);

announcementSchema.index({ isActive: 1, createdAt: -1 });
announcementSchema.index({ targetDepartments: 1 });

const Announcement = mongoose.model('Announcement', announcementSchema);
export default Announcement;

