import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { User, Student, Job, Application, PlacementRecord } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createNotification } from '../services/notificationService.js';
import { calculateStudentProfileCompletion } from '../utils/profileUtils.js';
import { RESUME_DIR } from '../middleware/uploadMiddleware.js';
import {
  extractSkillsFromPdfFile,
  compareStudentSkillsWithJobs
} from '../services/resumeAnalyzerService.js';
import { escapeRegex } from '../utils/regexUtils.js';

/**
 * GET /api/students
 * Admin & Faculty listing with search, filters, and pagination.
 */
const getStudents = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, [
    'createdAt',
    'academicDetails.cgpa',
    'academicDetails.graduationYear'
  ]);

  const filter = {};

  if (req.query.department) {
    filter['academicDetails.department'] = req.query.department;
  }
  if (req.query.graduationYear) {
    filter['academicDetails.graduationYear'] = Number(req.query.graduationYear);
  }
  if (req.query.minCgpa !== undefined && req.query.minCgpa !== '') {
    filter['academicDetails.cgpa'] = { $gte: Number(req.query.minCgpa) };
  }
  if (req.query.placementStatus) {
    filter.placementStatus = req.query.placementStatus;
  }
  if (req.query.verified === 'true' || req.query.verified === 'false') {
    filter.isVerifiedByAdmin = req.query.verified === 'true';
  }

  if (req.query.search?.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    const matchedUsers = await User.find({ role: 'student', email: regex }).select('_id');
    const matchedUserIds = matchedUsers.map((u) => u._id);

    filter.$or = [
      { 'personalDetails.fullName': regex },
      { 'academicDetails.rollNumber': regex },
      { 'academicDetails.enrollmentNumber': regex },
      ...(matchedUserIds.length > 0 ? [{ userId: { $in: matchedUserIds } }] : [])
    ];
  }

  const [students, total] = await Promise.all([
    Student.find(filter)
      .populate('userId', 'name email isActive isVerified lastLoginAt')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Student.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    message: 'Students retrieved successfully',
    data: students,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * GET /api/students/:id
 */
const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate('userId', 'name email isActive isVerified lastLoginAt createdAt')
    .populate('assignedFacultyId', 'fullName department designation');

  if (!student) {
    throw new ApiError(404, 'Student record not found.');
  }

  // Students can only view their own profile; admin/faculty can view any
  if (req.user.role === 'student' && student.userId._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to view another student profile.');
  }

  return sendSuccess(res, {
    message: 'Student profile retrieved',
    data: student
  });
});

/**
 * POST /api/students
 * Admin creates a student user + profile directly.
 */
const createStudent = asyncHandler(async (req, res) => {
  const payload = req.body;

  const existingUser = await User.findOne({ email: payload.email });
  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(payload.password, 12);
  const user = await User.create({
    name: payload.name,
    email: payload.email,
    passwordHash,
    role: 'student',
    isActive: true,
    isVerified: true
  });

  try {
    const student = await Student.create({
      userId: user._id,
      personalDetails: {
        fullName: payload.name,
        phone: payload.phone || ''
      },
      academicDetails: {
        institutionName: payload.institutionName || '',
        affiliatedUniversity: payload.affiliatedUniversity || '',
        enrollmentNumber: payload.enrollmentNumber,
        rollNumber: payload.rollNumber,
        course: payload.course,
        department: payload.department,
        currentSemester: payload.currentSemester || 1,
        graduationYear: payload.graduationYear,
        cgpa: payload.cgpa ?? 0,
        activeBacklogs: payload.activeBacklogs ?? 0,
        historyOfBacklogs: payload.historyOfBacklogs ?? 0
      },
      isVerifiedByAdmin: payload.isVerifiedByAdmin ?? true,
      verifiedBy: payload.isVerifiedByAdmin ? req.user._id : null
    });

    const populated = await Student.findById(student._id).populate(
      'userId',
      'name email isActive isVerified'
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Student created successfully',
      data: populated
    });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }
});

/**
 * PUT /api/students/:id
 * Admin updates student details or toggles active state.
 */
const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student record not found.');
  }

  const payload = req.body;

  if (payload.name || typeof payload.isActive === 'boolean') {
    const userUpdate = {};
    if (payload.name) {
      userUpdate.name = payload.name;
      student.personalDetails.fullName = payload.name;
    }
    if (typeof payload.isActive === 'boolean') {
      userUpdate.isActive = payload.isActive;
    }
    await User.findByIdAndUpdate(student.userId, { $set: userUpdate });
  }

  const personalFields = ['phone', 'dob', 'address'];
  personalFields.forEach((field) => {
    if (payload[field] !== undefined) {
      student.personalDetails[field] = payload[field];
    }
  });

  const academicFields = [
    'institutionName',
    'affiliatedUniversity',
    'course',
    'department',
    'currentSemester',
    'graduationYear',
    'tenthPercentage',
    'twelvePercentage',
    'diplomaPercentage',
    'cgpa',
    'activeBacklogs',
    'historyOfBacklogs'
  ];
  academicFields.forEach((field) => {
    if (payload[field] !== undefined) {
      student.academicDetails[field] = payload[field];
    }
  });

  if (payload.placementStatus !== undefined) {
    student.placementStatus = payload.placementStatus;
  }
  if (typeof payload.isVerifiedByAdmin === 'boolean') {
    student.isVerifiedByAdmin = payload.isVerifiedByAdmin;
    student.verifiedBy = payload.isVerifiedByAdmin ? req.user._id : null;
  }

  await student.save();

  const updated = await Student.findById(student._id).populate(
    'userId',
    'name email isActive isVerified lastLoginAt'
  );

  return sendSuccess(res, {
    message: 'Student updated successfully',
    data: updated
  });
});

/**
 * PATCH /api/students/:id/verify
 */
const verifyStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student record not found.');
  }

  const verified = req.body.isVerifiedByAdmin ?? true;
  student.isVerifiedByAdmin = Boolean(verified);
  student.verifiedBy = verified ? req.user._id : null;
  await student.save();

  await createNotification({
    recipientId: student.userId,
    title: verified ? 'Profile Verified by TPO' : 'Profile Verification Revoked',
    message: verified
      ? 'Your academic profile has been verified by the Training & Placement Office.'
      : 'Your profile verification status was updated. Contact your TPO for details.',
    type: 'verification',
    relatedEntity: { model: 'Student', id: student._id }
  });

  return sendSuccess(res, {
    message: verified ? 'Student verified successfully' : 'Student verification removed',
    data: student
  });
});

/**
 * DELETE /api/students/:id
 * Supports ?mode=deactivate (default safe deactivate) or ?mode=permanent (hard delete if needed).
 */
const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student record not found.');
  }

  if (req.query.mode === 'permanent') {
    await Promise.all([
      Application.deleteMany({ studentId: student._id }),
      PlacementRecord.deleteMany({ studentId: student._id }),
      Student.findByIdAndDelete(student._id),
      User.findByIdAndDelete(student.userId)
    ]);

    return sendSuccess(res, { message: 'Student account permanently deleted.' });
  }

  const user = await User.findByIdAndUpdate(
    student.userId,
    { $set: { isActive: false, refreshTokenHash: null } },
    { new: true }
  );

  return sendSuccess(res, {
    message: 'Student account deactivated.',
    data: { studentId: student._id, isActive: user?.isActive ?? false }
  });
});

/**
 * GET /api/students/me
 * Returns the authenticated student's own profile with recalculated completion score.
 */
const getMyStudentProfile = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id })
    .populate('userId', 'name email isActive isVerified lastLoginAt')
    .populate('assignedFacultyId', 'fullName department designation');

  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const computedCompletion = calculateStudentProfileCompletion(student);
  if (student.profileCompletion !== computedCompletion) {
    student.profileCompletion = computedCompletion;
    await student.save();
  }

  return sendSuccess(res, {
    message: 'Student profile retrieved',
    data: student
  });
});

/**
 * PUT /api/students/me
 * Student updates personal, academic, and professional details.
 */
const updateMyStudentProfile = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const { personalDetails, academicDetails, professionalDetails } = req.body;

  if (personalDetails) {
    if (personalDetails.fullName !== undefined) {
      student.personalDetails.fullName = personalDetails.fullName;
      await User.findByIdAndUpdate(req.user._id, { $set: { name: personalDetails.fullName } });
    }
    if (personalDetails.phone !== undefined) student.personalDetails.phone = personalDetails.phone;
    if (personalDetails.dob !== undefined) {
      student.personalDetails.dob = personalDetails.dob ? new Date(personalDetails.dob) : null;
    }
    if (personalDetails.address !== undefined) student.personalDetails.address = personalDetails.address;
  }

  if (academicDetails) {
    Object.entries(academicDetails).forEach(([key, val]) => {
      if (val !== undefined) {
        student.academicDetails[key] = val;
      }
    });
  }

  if (professionalDetails) {
    Object.entries(professionalDetails).forEach(([key, val]) => {
      if (val !== undefined) {
        if (key === 'certifications' && Array.isArray(val)) {
          student.professionalDetails.certifications = val.map((c) => ({
            ...c,
            issuedDate: c.issuedDate ? new Date(c.issuedDate) : null
          }));
        } else {
          student.professionalDetails[key] = val;
        }
      }
    });
  }

  student.profileCompletion = calculateStudentProfileCompletion(student);
  await student.save();

  const updated = await Student.findById(student._id).populate(
    'userId',
    'name email isActive isVerified lastLoginAt'
  );

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: updated
  });
});

/**
 * POST /api/students/upload-resume
 * Uploads or replaces the student's PDF resume securely.
 */
const uploadStudentResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select a valid PDF file (max 5 MB).');
  }

  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    await fs.unlink(req.file.path).catch(() => {});
    throw new ApiError(404, 'Student profile not found.');
  }

  // Delete previous resume file on disk when replacing
  if (student.resume?.fileUrl) {
    const oldFilename = path.basename(student.resume.fileUrl);
    if (oldFilename) {
      await fs.unlink(path.join(RESUME_DIR, oldFilename)).catch(() => {});
    }
  }

  student.resume = {
    fileName: req.file.originalname,
    fileUrl: `/uploads/resumes/${req.file.filename}`,
    fileSize: req.file.size,
    extractedSkills: student.resume?.extractedSkills || [],
    uploadedAt: new Date()
  };
  student.profileCompletion = calculateStudentProfileCompletion(student);
  await student.save();

  return sendSuccess(res, {
    message: 'Resume uploaded successfully',
    data: student
  });
});

/**
 * GET /api/students/me/resume/download
 * Streams the student's uploaded PDF resume (inline for preview or attachment for download).
 */
const downloadMyResume = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student || !student.resume?.fileUrl) {
    throw new ApiError(404, 'No uploaded resume found.');
  }

  const filename = path.basename(student.resume.fileUrl);
  const fullPath = path.join(RESUME_DIR, filename);

  if (req.query.inline === 'true') {
    res.setHeader('Content-Type', 'application/pdf');
    return res.sendFile(fullPath);
  }

  return res.download(fullPath, student.resume.fileName || 'resume.pdf');
});

/**
 * GET /api/students/:id/resume
 * Allows Admin, Faculty, or a Company (ONLY if the student applied to one of that Company's jobs)
 * to securely download a student's resume PDF.
 */
const downloadStudentResumeForStaff = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student || !student.resume?.fileUrl) {
    throw new ApiError(404, 'Student resume not found.');
  }

  if (req.user.role === 'company') {
    const { Company } = await import('../models/index.js');
    const company = await Company.findOne({ userId: req.user._id });
    if (!company) {
      throw new ApiError(403, 'Company profile not found.');
    }
    const hasApplication = await Application.exists({
      studentId: student._id,
      companyId: company._id
    });
    if (!hasApplication) {
      throw new ApiError(
        403,
        'Access denied. You can only download resumes of students who applied to your company.'
      );
    }
  } else if (req.user.role === 'student' && student.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied.');
  }

  const filename = path.basename(student.resume.fileUrl);
  const fullPath = path.join(RESUME_DIR, filename);
  return res.download(fullPath, student.resume.fileName || 'student-resume.pdf');
});

/**
 * POST /api/students/me/analyze-resume
 * Extracts skills from the student's uploaded PDF resume and compares against active Job postings.
 */
const analyzeMyResume = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }
  if (!student.resume?.fileUrl) {
    throw new ApiError(400, 'Please upload a PDF resume before running the Resume Analyzer.');
  }

  const activeJobs = await Job.find({
    status: 'active',
    approvalStatus: 'approved',
    applicationDeadline: { $gte: new Date() }
  })
    .populate('companyId', 'companyName')
    .limit(25);

  const jobSkillHints = activeJobs.flatMap((j) => j.requiredSkills || []);
  const fullPath = path.join(RESUME_DIR, path.basename(student.resume.fileUrl));

  const parsed = await extractSkillsFromPdfFile(fullPath, jobSkillHints);
  student.resume.extractedSkills = parsed.extractedSkills;
  await student.save();

  const jobComparisons = compareStudentSkillsWithJobs(student, activeJobs);

  return sendSuccess(res, {
    message: 'Resume analyzed successfully',
    data: {
      pageCount: parsed.pageCount,
      characterCount: parsed.characterCount,
      extractedSkills: parsed.extractedSkills,
      jobComparisons
    }
  });
});

export {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  verifyStudent,
  deleteStudent,
  getMyStudentProfile,
  updateMyStudentProfile,
  uploadStudentResume,
  downloadMyResume,
  downloadStudentResumeForStaff,
  analyzeMyResume
};

