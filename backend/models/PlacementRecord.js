import mongoose from 'mongoose';

const placementRecordSchema = new mongoose.Schema(
  {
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
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application reference is required'],
      unique: true
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true
    },
    graduationYear: {
      type: Number,
      required: [true, 'Graduation year is required']
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true
    },
    roleTitle: {
      type: String,
      required: [true, 'Role title is required'],
      trim: true
    },
    packageLpa: {
      type: Number,
      required: [true, 'Package in LPA is required'],
      min: 0
    },
    offerType: {
      type: String,
      enum: ['full_time', 'internship_ppo'],
      default: 'full_time'
    },
    offerStatus: {
      type: String,
      enum: ['offered', 'accepted', 'declined'],
      default: 'offered'
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recording user reference is required']
    },
    recordedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: 'placementrecords'
  }
);

placementRecordSchema.index({ studentId: 1 });
placementRecordSchema.index({ companyId: 1, academicYear: 1 });
placementRecordSchema.index({ department: 1, graduationYear: 1 });

const PlacementRecord = mongoose.model('PlacementRecord', placementRecordSchema);
export default PlacementRecord;

