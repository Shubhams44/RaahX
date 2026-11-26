import { Job, Company, Application, Student, InstitutionSettings } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { evaluateStudentEligibility } from '../services/eligibilityService.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/jobs
 * Companies see strictly their own jobs; Admins see all; Students/Faculty see approved active jobs.
 */
const getJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, [
    'createdAt',
    'applicationDeadline',
    'packageLpa.max'
  ]);

  const filter = {};

  if (req.user.role === 'company') {
    const myCompany = await Company.findOne({ userId: req.user._id });
    if (!myCompany) {
      throw new ApiError(404, 'Company profile not found.');
    }
    filter.companyId = myCompany._id;
  } else if (req.user.role === 'student' || req.user.role === 'faculty') {
    filter.approvalStatus = 'approved';
    filter.status = 'active';
  } else {
    // Admin filters
    if (req.query.approvalStatus) filter.approvalStatus = req.query.approvalStatus;
    if (req.query.companyId) filter.companyId = req.query.companyId;
  }

  if (req.query.status && (req.user.role === 'admin' || req.user.role === 'company')) {
    filter.status = req.query.status;
  }
  if (req.query.jobType) {
    filter.jobType = req.query.jobType;
  }
  if (req.query.department) {
    filter.$or = [
      { 'eligibility.eligibleDepartments': { $size: 0 } },
      { 'eligibility.eligibleDepartments': req.query.department }
    ];
  }
  if (req.query.location) {
    filter.location = new RegExp(escapeRegex(req.query.location.trim()), 'i');
  }
  if (req.query.minPackage) {
    filter['packageLpa.max'] = { $gte: Number(req.query.minPackage) };
  }
  if (req.query.search?.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [{ title: regex }, { description: regex }, { location: regex }, { requiredSkills: regex }]
      }
    ];
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('companyId', 'companyName logoUrl industry headquarters approvalStatus')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Job.countDocuments(filter)
  ]);

  // Attach applicant counts per job cleanly via aggregation
  const jobIds = jobs.map((j) => j._id);
  const appCounts = await Application.aggregate([
    { $match: { jobId: { $in: jobIds } } },
    { $group: { _id: '$jobId', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(appCounts.map((item) => [String(item._id), item.count]));

  const enrichedJobs = jobs.map((job) => ({
    ...job.toObject(),
    applicantCount: countMap.get(String(job._id)) || 0
  }));

  if (req.user.role === 'student') {
    const [student, settings] = await Promise.all([
      Student.findOne({ userId: req.user._id }),
      InstitutionSettings.findOne({ singletonKey: 'PRIMARY_INSTITUTION' })
    ]);

    const myApps = student
      ? await Application.find({ studentId: student._id, jobId: { $in: jobIds } }).select(
          '_id jobId status'
        )
      : [];
    const appMap = new Map(myApps.map((a) => [String(a.jobId), a]));

    let studentEnriched = enrichedJobs.map((job) => {
      const eligibilityResult = evaluateStudentEligibility(student, job, settings);
      const myApp = appMap.get(String(job._id)) || null;
      return {
        ...job,
        eligibilityResult,
        myApplication: myApp
          ? { _id: myApp._id, status: myApp.status }
          : null
      };
    });

    if (req.query.eligibleOnly === 'true') {
      studentEnriched = studentEnriched.filter((j) => j.eligibilityResult.isEligible);
    }

    return sendSuccess(res, {
      message: 'Jobs retrieved successfully',
      data: studentEnriched,
      meta: buildPaginationMeta(total, page, limit)
    });
  }

  return sendSuccess(res, {
    message: 'Jobs retrieved successfully',
    data: enrichedJobs,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * GET /api/jobs/recommended
 * Returns active approved jobs ranked by eligibility and skill match for the authenticated student.
 */
const getRecommendedJobs = asyncHandler(async (req, res) => {
  const [student, settings, activeJobs] = await Promise.all([
    Student.findOne({ userId: req.user._id }),
    InstitutionSettings.findOne({ singletonKey: 'PRIMARY_INSTITUTION' }),
    Job.find({
      status: 'active',
      approvalStatus: 'approved',
      applicationDeadline: { $gte: new Date() }
    }).populate('companyId', 'companyName logoUrl industry headquarters')
  ]);

  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const appliedJobIds = new Set(
    (await Application.find({ studentId: student._id }).select('jobId')).map((a) => String(a.jobId))
  );

  const recommended = activeJobs
    .filter((job) => !appliedJobIds.has(String(job._id)))
    .map((job) => {
      const eligibilityResult = evaluateStudentEligibility(student, job, settings);
      return {
        ...job.toObject(),
        eligibilityResult
      };
    })
    .filter((job) => job.eligibilityResult.isEligible)
    .sort((a, b) => b.eligibilityResult.skillMatchScore - a.eligibilityResult.skillMatchScore)
    .slice(0, 6);

  return sendSuccess(res, {
    message: 'Recommended jobs computed',
    data: recommended
  });
});

/**
 * GET /api/jobs/:id
 */
const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate(
    'companyId',
    'companyName logoUrl industry website description headquarters hrContact approvalStatus'
  );

  if (!job) {
    throw new ApiError(404, 'Job posting not found.');
  }

  if (req.user.role === 'company') {
    const myCompany = await Company.findOne({ userId: req.user._id });
    if (!myCompany || job.companyId._id.toString() !== myCompany._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only access your own job postings.');
    }
  } else if (
    req.user.role === 'student' &&
    (job.approvalStatus !== 'approved' || job.status !== 'active')
  ) {
    throw new ApiError(403, 'This job posting is not currently available.');
  }

  return sendSuccess(res, {
    message: 'Job details retrieved',
    data: job
  });
});

/**
 * POST /api/jobs
 */
const createJob = asyncHandler(async (req, res) => {
  let targetCompany;

  if (req.user.role === 'company') {
    targetCompany = await Company.findOne({ userId: req.user._id });
    if (!targetCompany) {
      throw new ApiError(404, 'Company profile not found.');
    }
    if (targetCompany.approvalStatus !== 'approved') {
      throw new ApiError(
        403,
        'Your company registration must be approved by the TPO before posting jobs.'
      );
    }
  } else {
    if (!req.body.companyId) {
      throw new ApiError(400, 'companyId is required when Admin creates a job.');
    }
    targetCompany = await Company.findById(req.body.companyId);
    if (!targetCompany) {
      throw new ApiError(404, 'Target company not found.');
    }
  }

  const job = await Job.create({
    companyId: targetCompany._id,
    createdBy: req.user._id,
    title: req.body.title,
    jobType: req.body.jobType,
    description: req.body.description,
    responsibilities: req.body.responsibilities || [],
    requiredSkills: req.body.requiredSkills || [],
    packageLpa: req.body.packageLpa || { min: 0, max: 0 },
    stipendMonthly: req.body.stipendMonthly || 0,
    location: req.body.location,
    workMode: req.body.workMode || 'onsite',
    openingsCount: req.body.openingsCount || 1,
    eligibility: req.body.eligibility || {},
    applicationDeadline: new Date(req.body.applicationDeadline),
    status: req.body.status || 'active',
    approvalStatus: req.user.role === 'admin' ? 'approved' : 'pending',
    approvedBy: req.user.role === 'admin' ? req.user._id : null
  });

  const populated = await Job.findById(job._id).populate(
    'companyId',
    'companyName logoUrl industry headquarters'
  );

  return sendSuccess(res, {
    statusCode: 201,
    message:
      req.user.role === 'admin'
        ? 'Job created and approved.'
        : 'Job created successfully. Pending TPO approval.',
    data: populated
  });
});

/**
 * PUT /api/jobs/:id
 */
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job posting not found.');
  }

  if (req.user.role === 'company') {
    const myCompany = await Company.findOne({ userId: req.user._id });
    if (!myCompany || job.companyId.toString() !== myCompany._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only edit your own job postings.');
    }
  }

  const updatableFields = [
    'title',
    'jobType',
    'description',
    'responsibilities',
    'requiredSkills',
    'packageLpa',
    'stipendMonthly',
    'location',
    'workMode',
    'openingsCount',
    'eligibility',
    'status'
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  });

  if (req.body.applicationDeadline) {
    job.applicationDeadline = new Date(req.body.applicationDeadline);
  }

  await job.save();

  const populated = await Job.findById(job._id).populate(
    'companyId',
    'companyName logoUrl industry headquarters'
  );

  return sendSuccess(res, {
    message: 'Job updated successfully',
    data: populated
  });
});

/**
 * PATCH /api/jobs/:id/approval
 * Admin approves or rejects a job posting.
 */
const updateJobApproval = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        approvalStatus: req.body.approvalStatus,
        approvedBy: req.body.approvalStatus === 'approved' ? req.user._id : null
      }
    },
    { new: true }
  ).populate('companyId', 'companyName');

  if (!job) {
    throw new ApiError(404, 'Job posting not found.');
  }

  return sendSuccess(res, {
    message: `Job ${req.body.approvalStatus} successfully`,
    data: job
  });
});

/**
 * DELETE /api/jobs/:id
 */
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job posting not found.');
  }

  if (req.user.role === 'company') {
    const myCompany = await Company.findOne({ userId: req.user._id });
    if (!myCompany || job.companyId.toString() !== myCompany._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only delete your own job postings.');
    }
  }

  const applicationCount = await Application.countDocuments({ jobId: job._id });
  if (applicationCount > 0) {
    // Preserve audit trail if students have already applied by closing instead of hard-deleting
    job.status = 'closed';
    await job.save();
    return sendSuccess(res, {
      message: 'Job has existing applications and was closed instead of deleted.',
      data: job
    });
  }

  await Job.findByIdAndDelete(job._id);
  return sendSuccess(res, {
    message: 'Job deleted successfully'
  });
});

export {
  getJobs,
  getRecommendedJobs,
  getJobById,
  createJob,
  updateJob,
  updateJobApproval,
  deleteJob
};

