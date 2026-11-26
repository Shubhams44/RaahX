import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000 },
    techStack: { type: [String], default: [] },
    repoUrl: { type: String, trim: true, default: '' },
    liveUrl: { type: String, trim: true, default: '' }
  },
  { _id: true }
);

const internshipSchema = new mongoose.Schema(
  {
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    duration: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, maxlength: 1000 }
  },
  { _id: true }
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    issuer: { type: String, trim: true, default: '' },
    issuedDate: { type: Date },
    credentialUrl: { type: String, trim: true, default: '' }
  },
  { _id: true }
);

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true
    },
    personalDetails: {
      fullName: { type: String, required: [true, 'Student full name is required'], trim: true },
      phone: { type: String, trim: true, default: '' },
      dob: { type: Date, default: null },
      address: { type: String, trim: true, maxlength: 500, default: '' },
      profilePicture: { type: String, trim: true, default: '' }
    },
    academicDetails: {
      institutionName: { type: String, trim: true, default: '' },
      affiliatedUniversity: { type: String, trim: true, default: '' },
      enrollmentNumber: {
        type: String,
        required: [true, 'Enrollment number is required'],
        unique: true,
        trim: true,
        uppercase: true
      },
      rollNumber: {
        type: String,
        required: [true, 'Roll number is required'],
        unique: true,
        trim: true,
        uppercase: true
      },
      course: { type: String, required: [true, 'Course is required'], trim: true },
      department: { type: String, required: [true, 'Department is required'], trim: true },
      currentSemester: { type: Number, min: 1, max: 12, default: 1 },
      graduationYear: {
        type: Number,
        required: [true, 'Graduation year is required'],
        min: 2000,
        max: 2100
      },
      tenthPercentage: { type: Number, min: 0, max: 100, default: 0 },
      twelvePercentage: { type: Number, min: 0, max: 100, default: 0 },
      diplomaPercentage: { type: Number, min: 0, max: 100, default: null },
      cgpa: { type: Number, required: true, min: 0, max: 10, default: 0 },
      activeBacklogs: { type: Number, min: 0, default: 0 },
      historyOfBacklogs: { type: Number, min: 0, default: 0 }
    },
    professionalDetails: {
      technicalSkills: { type: [String], default: [] },
      programmingLanguages: { type: [String], default: [] },
      projects: { type: [projectSchema], default: [] },
      internships: { type: [internshipSchema], default: [] },
      certifications: { type: [certificationSchema], default: [] },
      achievements: { type: [String], default: [] },
      linkedin: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' }
    },
    resume: {
      fileName: { type: String, trim: true, default: '' },
      fileUrl: { type: String, trim: true, default: '' },
      fileSize: { type: Number, min: 0, default: 0 },
      extractedSkills: { type: [String], default: [] },
      uploadedAt: { type: Date, default: null }
    },
    assignedFacultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      default: null
    },
    isVerifiedByAdmin: {
      type: Boolean,
      default: false
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    placementStatus: {
      type: String,
      enum: ['unplaced', 'placed', 'opted_out'],
      default: 'unplaced'
    },
    offersCount: {
      type: Number,
      min: 0,
      default: 0
    },
    highestPackageLpa: {
      type: Number,
      min: 0,
      default: 0
    },
    mockInterviewScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    aptitudeAverageScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    facultyFeedback: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    recommendedByFaculty: {
      type: Boolean,
      default: false
    },
    profileCompletion: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    }
  },
  {
    timestamps: true,
    collection: 'students'
  }
);

studentSchema.index({
  'academicDetails.department': 1,
  'academicDetails.graduationYear': 1,
  'academicDetails.cgpa': -1
});
studentSchema.index({ assignedFacultyId: 1 });
studentSchema.index({ placementStatus: 1, isVerifiedByAdmin: 1 });

const Student = mongoose.model('Student', studentSchema);
export default Student;

