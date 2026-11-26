import mongoose from 'mongoose';

const institutionSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'PRIMARY_INSTITUTION',
      unique: true
    },
    institutionName: {
      type: String,
      required: [true, 'Institution name is required'],
      trim: true,
      default: 'Institution Placement Cell'
    },
    shortName: {
      type: String,
      trim: true,
      default: 'T&P Cell'
    },
    affiliatedUniversity: {
      type: String,
      trim: true,
      default: ''
    },
    logoUrl: {
      type: String,
      trim: true,
      default: ''
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },
    website: {
      type: String,
      trim: true,
      default: ''
    },
    departments: {
      type: [String],
      default: ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE']
    },
    courses: {
      type: [String],
      default: ['B.Tech', 'M.Tech', 'MCA', 'MBA', 'BCA', 'B.Sc']
    },
    activeAcademicYear: {
      type: String,
      trim: true,
      default: '2026-27'
    },
    placementPolicy: {
      allowMultipleOffers: { type: Boolean, default: true },
      maxOffersPerStudent: { type: Number, min: 1, default: 2 },
      dreamPackageThresholdLpa: { type: Number, min: 0, default: 10 }
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'institutionsettings'
  }
);

const InstitutionSettings = mongoose.model('InstitutionSettings', institutionSettingsSchema);
export default InstitutionSettings;

