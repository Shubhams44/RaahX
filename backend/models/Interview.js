import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application reference is required']
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required']
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required']
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job reference is required']
    },
    roundNumber: {
      type: Number,
      required: true,
      min: [1, 'Round number must be at least 1'],
      default: 1
    },
    roundName: {
      type: String,
      required: [true, 'Round name is required'],
      trim: true,
      maxlength: 120
    },
    roundType: {
      type: String,
      enum: ['aptitude', 'technical', 'gd', 'managerial', 'hr'],
      required: [true, 'Round type is required']
    },
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date is required']
    },
    scheduledTime: {
      type: String,
      required: [true, 'Scheduled time is required'],
      trim: true
    },
    durationMinutes: {
      type: Number,
      min: 10,
      default: 45
    },
    mode: {
      type: String,
      enum: ['online', 'offline'],
      required: true,
      default: 'online'
    },
    venueOrLink: {
      type: String,
      required: [true, 'Venue or meeting link is required'],
      trim: true
    },
    interviewerName: {
      type: String,
      trim: true,
      default: ''
    },
    result: {
      type: String,
      enum: ['pending', 'cleared', 'failed', 'rescheduled', 'absent'],
      default: 'pending'
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    scheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Scheduler user reference is required']
    }
  },
  {
    timestamps: true,
    collection: 'interviews'
  }
);

interviewSchema.index({ applicationId: 1, roundNumber: 1 }, { unique: true });
interviewSchema.index({ studentId: 1, scheduledDate: 1 });
interviewSchema.index({ companyId: 1, scheduledDate: 1 });

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;

