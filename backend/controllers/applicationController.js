import {
  Application,
  Company,
  Job,
  Student,
  PlacementRecord,
  InstitutionSettings
} from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createNotification } from '../services/notificationService.js';
import { evaluateStudentEligibility } from '../services/eligibilityService.js';
import { sendApplicationStatusEmail } from '../services/emailService.js';
import { escapeRegex } from '../utils/regexUtils.js';

const WITHDRAWABLE_STATUSES = ['applied', 'under_review', 'shortlisted', 'assessment'];

/**
 * POST /api/applications
 * Student submits an application after server-side eligibility & duplicate checks.
 */
const applyForJob = asyncHandler(async (req, res) => {
  const { jobId, coverNote } = req.body;
  if (!jobId) {
    throw new ApiError(400, 'jobId is required.');
  }

  const [student, job, settings] = await Promise.all([
    Student.findOne({ userId: req.user._id }),
    Job.findById(jobId).populate('companyId'),
    InstitutionSettings.findOne({ singletonKey: 'PRIMARY_INSTITUTION' })
  ]);

  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }
  if (!job) {
    throw new ApiError(404, 'Job posting not found.');
  }

  const existingApp = await Application.findOne({ studentId: student._id, jobId: job._id });
  if (existingApp) {
    throw new ApiError(409, 'You have already applied for this job.');
  }

  const eligibility = evaluateStudentEligibility(student, job, settings);
  if (!eligibility.isEligible) {
    throw new ApiError(
      400,
      eligibility.reasons[0] || 'You do not meet the eligibility criteria for this job.',
      eligibility.reasons.map((r) => ({ field: 'eligibility', message: r }))
    );
  }

  const application = await Application.create({
    studentId: student._id,
    jobId: job._id,
    companyId: job.companyId._id,
    status: 'applied',
    statusHistory: [
      {
        status: 'applied',
        changedBy: req.user._id,
        note: 'Application submitted online',
        changedAt: new Date()
      }
    ],
    resumeSnapshotUrl: student.resume?.fileUrl || '',
    eligibilitySnapshot: {
      isEligible: true,
      checkedAt: new Date(),
      reasons: []
    },
    skillMatchScore: eligibility.skillMatchScore,
    coverNote: coverNote || ''
  });

  if (job.companyId?.userId) {
    await createNotification({
      recipientId: job.companyId.userId,
      title: 'New Job Application',
      message: `${student.personalDetails.fullName} (${student.academicDetails.department}, CGPA ${student.academicDetails.cgpa}) applied for ${job.title}.`,
      type: 'application',
      relatedEntity: { model: 'Application', id: application._id }
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Application submitted successfully',
    data: application
  });
});

/**
 * GET /api/applications/my
 * Returns all applications submitted by the authenticated student.
 */
const getMyApplications = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const filter = { studentId: student._id };
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const applications = await Application.find(filter)
    .populate('jobId', 'title jobType packageLpa location workMode applicationDeadline')
    .populate('companyId', 'companyName logoUrl industry')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    message: 'Student applications retrieved',
    data: applications
  });
});

/**
 * PATCH /api/applications/:id/withdraw
 * Student withdraws an active application before final selection/rejection.
 */
const withdrawApplication = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const application = await Application.findById(req.params.id)
    .populate('jobId', 'title')
    .populate('companyId', 'companyName userId');

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (application.studentId.toString() !== student._id.toString()) {
    throw new ApiError(403, 'You can only withdraw your own applications.');
  }

  if (!WITHDRAWABLE_STATUSES.includes(application.status)) {
    throw new ApiError(
      400,
      `Application cannot be withdrawn once its status is "${application.status.replace(/_/g, ' ')}".`
    );
  }

  application.status = 'withdrawn';
  application.withdrawnAt = new Date();
  application.statusHistory.push({
    status: 'withdrawn',
    changedBy: req.user._id,
    note: req.body?.note || 'Withdrawn by student',
    changedAt: new Date()
  });

  await application.save();

  if (application.companyId?.userId) {
    await createNotification({
      recipientId: application.companyId.userId,
      title: 'Application Withdrawn',
      message: `${student.personalDetails.fullName} withdrew their application for ${application.jobId?.title}.`,
      type: 'application',
      relatedEntity: { model: 'Application', id: application._id }
    });
  }

  return sendSuccess(res, {
    message: 'Application withdrawn successfully',
    data: application
  });
});

/**
 * GET /api/applications
 * Admin sees all applications; Company sees strictly applications to its own jobs.
 */
const getApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, ['createdAt', 'skillMatchScore']);
  const filter = {};

  if (req.user.role === 'company') {
    const myCompany = await Company.findOne({ userId: req.user._id });
    if (!myCompany) {
      throw new ApiError(404, 'Company profile not found.');
    }
    filter.companyId = myCompany._id;
  } else if (req.query.companyId) {
    filter.companyId = req.query.companyId;
  }

  if (req.query.jobId) filter.jobId = req.query.jobId;
  if (req.query.status) filter.status = req.query.status;

  // Optional student filters (department, minCgpa, graduationYear, skill, search)
  const hasStudentFilter =
    req.query.department ||
    req.query.minCgpa ||
    req.query.graduationYear ||
    req.query.skill ||
    req.query.search;

  if (hasStudentFilter) {
    const studentQuery = {};
    if (req.query.department) {
      studentQuery['academicDetails.department'] = req.query.department;
    }
    if (req.query.graduationYear) {
      studentQuery['academicDetails.graduationYear'] = Number(req.query.graduationYear);
    }
    if (req.query.minCgpa) {
      studentQuery['academicDetails.cgpa'] = { $gte: Number(req.query.minCgpa) };
    }
    if (req.query.skill) {
      const skillRegex = new RegExp(escapeRegex(req.query.skill.trim()), 'i');
      studentQuery.$or = [
        { 'professionalDetails.technicalSkills': skillRegex },
        { 'professionalDetails.programmingLanguages': skillRegex }
      ];
    }
    if (req.query.search?.trim()) {
      const searchRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      studentQuery.$and = [
        ...(studentQuery.$and || []),
        {
          $or: [
            { 'personalDetails.fullName': searchRegex },
            { 'academicDetails.rollNumber': searchRegex }
          ]
        }
      ];
    }

    const matchingStudents = await Student.find(studentQuery).select('_id');
    filter.studentId = { $in: matchingStudents.map((s) => s._id) };
  }

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate({
        path: 'studentId',
        select:
          'personalDetails academicDetails professionalDetails.technicalSkills resume placementStatus userId',
        populate: { path: 'userId', select: 'name email' }
      })
      .populate('jobId', 'title jobType packageLpa location')
      .populate('companyId', 'companyName logoUrl')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Application.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    message: 'Applications retrieved successfully',
    data: applications,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * GET /api/applications/:id
 */
const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'name email' }
    })
    .populate('jobId')
    .populate('companyId', 'companyName logoUrl industry headquarters userId');

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (req.user.role === 'company') {
    if (application.companyId.userId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only view applications to your own jobs.');
    }
  } else if (req.user.role === 'student') {
    if (application.studentId.userId._id.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only view your own applications.');
    }
  }

  return sendSuccess(res, {
    message: 'Application details retrieved',
    data: application
  });
});

/**
 * PATCH /api/applications/:id/status
 * Company (owner) or Admin updates recruitment stage; records PlacementRecord when selected.
 */
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note, offeredPackageLpa, offerDetails } = req.body;

  const application = await Application.findById(req.params.id)
    .populate('studentId')
    .populate('jobId')
    .populate('companyId');

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (req.user.role === 'company') {
    if (application.companyId.userId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only update applicants for your own jobs.');
    }
  }

  if (application.status === 'withdrawn') {
    throw new ApiError(400, 'Cannot modify an application that the student has withdrawn.');
  }

  application.status = status;
  application.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: note || '',
    changedAt: new Date()
  });

  if (status === 'selected') {
    const pkg =
      offeredPackageLpa !== undefined && offeredPackageLpa !== null
        ? Number(offeredPackageLpa)
        : application.jobId.packageLpa?.max || application.jobId.packageLpa?.min || 0;

    application.offeredPackageLpa = pkg;
    application.offerDetails = offerDetails || '';

    const settings = await InstitutionSettings.findOne({ singletonKey: 'PRIMARY_INSTITUTION' });
    const academicYear = settings?.activeAcademicYear || '2026-27';

    await PlacementRecord.findOneAndUpdate(
      { applicationId: application._id },
      {
        $set: {
          studentId: application.studentId._id,
          companyId: application.companyId._id,
          jobId: application.jobId._id,
          applicationId: application._id,
          academicYear,
          graduationYear: application.studentId.academicDetails.graduationYear,
          department: application.studentId.academicDetails.department,
          roleTitle: application.jobId.title,
          packageLpa: pkg,
          offerType: application.jobId.jobType === 'internship' ? 'internship_ppo' : 'full_time',
          offerStatus: 'offered',
          recordedBy: req.user._id
        }
      },
      { upsert: true, new: true }
    );

    const totalOffers = await PlacementRecord.countDocuments({
      studentId: application.studentId._id
    });
    const bestOffer = await PlacementRecord.findOne({
      studentId: application.studentId._id
    }).sort({ packageLpa: -1 });

    await Student.findByIdAndUpdate(application.studentId._id, {
      $set: {
        placementStatus: 'placed',
        offersCount: totalOffers,
        highestPackageLpa: bestOffer?.packageLpa || pkg
      }
    });
  }

  await application.save();

  await createNotification({
    recipientId: application.studentId.userId,
    title: `Application ${status.replace(/_/g, ' ').toUpperCase()}`,
    message: `Your application for ${application.jobId.title} at ${application.companyId.companyName} moved to "${status.replace(/_/g, ' ')}".`,
    type: 'application',
    relatedEntity: { model: 'Application', id: application._id }
  });

  if (['shortlisted', 'selected', 'rejected'].includes(status)) {
    const { User } = await import('../models/index.js');
    const studentUser = await User.findById(application.studentId.userId).select('email');
    if (studentUser?.email) {
      await sendApplicationStatusEmail({
        to: studentUser.email,
        studentName: application.studentId.personalDetails?.fullName || 'Student',
        companyName: application.companyId.companyName,
        jobTitle: application.jobId.title,
        status
      }).catch(() => {});
    }
  }

  return sendSuccess(res, {
    message: 'Application status updated successfully',
    data: application
  });
});

export {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  getApplications,
  getApplicationById,
  updateApplicationStatus
};

