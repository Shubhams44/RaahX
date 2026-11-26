import mongoose from 'mongoose';

const APPLICATION_STATUSES = [
  'applied',
  'under_review',
  'shortlisted',
  'assessment',
  'interview_scheduled',
  'selected',
  'rejected',
  'withdrawn'
];

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required']
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job reference is required']
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required']
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'applied'
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: []
    },
    resumeSnapshotUrl: {
      type: String,
      trim: true,
      default: ''
    },
    eligibilitySnapshot: {
      isEligible: { type: Boolean, default: true },
      checkedAt: { type: Date, default: Date.now },
      reasons: { type: [String], default: [] }
    },
    skillMatchScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    coverNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    offeredPackageLpa: {
      type: Number,
      min: 0,
      default: null
    },
    offerDetails: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    withdrawnAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'applications'
  }
);

// Prevent duplicate applications for the same student and job at database level
applicationSchema.index({ studentId: 1, jobId: 1 }, { unique: true });
applicationSchema.index({ companyId: 1, status: 1 });
applicationSchema.index({ jobId: 1, status: 1 });

const Application = mongoose.model('Application', applicationSchema);
export { APPLICATION_STATUSES };
export default Application;

