import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required']
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator user reference is required']
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [150, 'Job title cannot exceed 150 characters']
    },
    jobType: {
      type: String,
      enum: ['full_time', 'internship', 'ppo'],
      required: true,
      default: 'full_time'
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters']
    },
    responsibilities: {
      type: [String],
      default: []
    },
    requiredSkills: {
      type: [String],
      default: []
    },
    packageLpa: {
      min: { type: Number, min: 0, default: 0 },
      max: { type: Number, min: 0, default: 0 }
    },
    stipendMonthly: {
      type: Number,
      min: 0,
      default: 0
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true
    },
    workMode: {
      type: String,
      enum: ['onsite', 'hybrid', 'remote'],
      default: 'onsite'
    },
    openingsCount: {
      type: Number,
      min: [1, 'Openings count must be at least 1'],
      default: 1
    },
    eligibility: {
      minCgpa: { type: Number, min: 0, max: 10, default: 0 },
      maxActiveBacklogs: { type: Number, min: 0, default: 0 },
      allowHistoryBacklogs: { type: Boolean, default: true },
      eligibleDepartments: { type: [String], default: [] },
      eligibleCourses: { type: [String], default: [] },
      graduationYears: { type: [Number], default: [] },
      minTenthPercentage: { type: Number, min: 0, max: 100, default: 0 },
      minTwelvePercentage: { type: Number, min: 0, max: 100, default: 0 }
    },
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required']
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'closed'],
      default: 'active'
    }
  },
  {
    timestamps: true,
    collection: 'jobs'
  }
);

jobSchema.index({ companyId: 1, status: 1 });
jobSchema.index({ status: 1, approvalStatus: 1, applicationDeadline: 1 });
jobSchema.index({ 'eligibility.eligibleDepartments': 1 });

const Job = mongoose.model('Job', jobSchema);
export default Job;

