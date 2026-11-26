import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { User, Company, Job, PlacementRecord } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createNotification } from '../services/notificationService.js';
import { LOGO_DIR } from '../middleware/uploadMiddleware.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/companies
 */
const getCompanies = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, ['createdAt', 'companyName']);

  const filter = {};
  if (req.query.approvalStatus) {
    filter.approvalStatus = req.query.approvalStatus;
  }
  if (req.query.industry) {
    filter.industry = new RegExp(escapeRegex(req.query.industry.trim()), 'i');
  }
  if (req.query.search?.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { companyName: regex },
      { companyEmail: regex },
      { industry: regex },
      { headquarters: regex }
    ];
  }

  const [companies, total] = await Promise.all([
    Company.find(filter)
      .populate('userId', 'name email isActive lastLoginAt')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Company.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    message: 'Companies retrieved successfully',
    data: companies,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * GET /api/companies/:id
 * Includes live job count and placement records for recruitment history.
 */
const getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id).populate(
    'userId',
    'name email isActive lastLoginAt'
  );

  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  const [jobs, placements] = await Promise.all([
    Job.find({ companyId: company._id }).select('title jobType status packageLpa applicationDeadline').sort({ createdAt: -1 }),
    PlacementRecord.find({ companyId: company._id })
      .populate({ path: 'studentId', select: 'personalDetails.fullName academicDetails.department academicDetails.rollNumber' })
      .sort({ recordedAt: -1 })
  ]);

  return sendSuccess(res, {
    message: 'Company details retrieved',
    data: {
      company,
      jobs,
      placements
    }
  });
});

/**
 * POST /api/companies
 * Admin creates a recruiter account + company profile directly.
 */
const createCompany = asyncHandler(async (req, res) => {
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
    role: 'company',
    isActive: true,
    isVerified: payload.approvalStatus === 'approved'
  });

  try {
    const company = await Company.create({
      userId: user._id,
      companyName: payload.companyName,
      companyEmail: payload.companyEmail,
      industry: payload.industry,
      website: payload.website || '',
      headquarters: payload.headquarters || '',
      description: payload.description || '',
      hrContact: {
        name: payload.hrContactName || payload.name,
        phone: payload.hrContactPhone || '',
        designation: payload.hrContactDesignation || ''
      },
      approvalStatus: payload.approvalStatus || 'approved',
      verifiedBy: payload.approvalStatus === 'approved' ? req.user._id : null,
      verifiedAt: payload.approvalStatus === 'approved' ? new Date() : null
    });

    const populated = await Company.findById(company._id).populate(
      'userId',
      'name email isActive'
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Company created successfully',
      data: populated
    });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }
});

/**
 * PUT /api/companies/:id
 */
const updateCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  if (req.user.role === 'company' && company.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only update your own company profile.');
  }

  const allowedFields = ['companyName', 'industry', 'website', 'headquarters', 'description', 'logoUrl'];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      company[field] = req.body[field];
    }
  });

  if (req.body.hrContact) {
    company.hrContact = {
      ...company.hrContact.toObject?.(),
      ...req.body.hrContact
    };
  }

  await company.save();

  return sendSuccess(res, {
    message: 'Company updated successfully',
    data: company
  });
});

/**
 * PATCH /api/companies/:id/approval
 */
const updateCompanyApproval = asyncHandler(async (req, res) => {
  const { approvalStatus, rejectionReason } = req.body;
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  company.approvalStatus = approvalStatus;
  company.rejectionReason = approvalStatus === 'rejected' ? rejectionReason || '' : '';
  company.verifiedBy = req.user._id;
  company.verifiedAt = new Date();
  await company.save();

  await User.findByIdAndUpdate(company.userId, {
    $set: { isVerified: approvalStatus === 'approved' }
  });

  await createNotification({
    recipientId: company.userId,
    title: `Company Registration ${approvalStatus.toUpperCase()}`,
    message:
      approvalStatus === 'approved'
        ? `${company.companyName} has been approved by the TPO. You can now post job openings.`
        : `${company.companyName} registration status updated to "${approvalStatus}". ${rejectionReason || ''}`.trim(),
    type: 'verification',
    relatedEntity: { model: 'Company', id: company._id }
  });

  return sendSuccess(res, {
    message: `Company ${approvalStatus} successfully`,
    data: company
  });
});

/**
 * DELETE /api/companies/:id
 */
const deleteCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  await User.findByIdAndUpdate(company.userId, {
    $set: { isActive: false, refreshTokenHash: null }
  });

  return sendSuccess(res, {
    message: 'Company recruiter account deactivated.',
    data: { companyId: company._id }
  });
});

/**
 * GET /api/companies/me
 */
const getMyCompanyProfile = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ userId: req.user._id }).populate(
    'userId',
    'name email isActive isVerified lastLoginAt'
  );

  if (!company) {
    throw new ApiError(404, 'Company profile not found.');
  }

  return sendSuccess(res, {
    message: 'Company profile retrieved',
    data: company
  });
});

/**
 * PUT /api/companies/me
 */
const updateMyCompanyProfile = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ userId: req.user._id });
  if (!company) {
    throw new ApiError(404, 'Company profile not found.');
  }

  const allowedFields = ['companyName', 'industry', 'website', 'headquarters', 'description'];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      company[field] = req.body[field];
    }
  });

  if (req.body.hrContact) {
    company.hrContact = {
      ...company.hrContact.toObject?.(),
      ...req.body.hrContact
    };
  }

  await company.save();

  return sendSuccess(res, {
    message: 'Company profile updated successfully',
    data: company
  });
});

/**
 * POST /api/companies/me/logo
 */
const uploadCompanyLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a valid PNG, JPG, or WEBP logo image.');
  }

  const company = await Company.findOne({ userId: req.user._id });
  if (!company) {
    await fs.unlink(req.file.path).catch(() => {});
    throw new ApiError(404, 'Company profile not found.');
  }

  if (company.logoUrl?.startsWith('/uploads/logos/')) {
    const oldFilename = path.basename(company.logoUrl);
    if (oldFilename) {
      await fs.unlink(path.join(LOGO_DIR, oldFilename)).catch(() => {});
    }
  }

  company.logoUrl = `/uploads/logos/${req.file.filename}`;
  await company.save();

  return sendSuccess(res, {
    message: 'Company logo uploaded successfully',
    data: company
  });
});

export {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  updateCompanyApproval,
  deleteCompany,
  getMyCompanyProfile,
  updateMyCompanyProfile,
  uploadCompanyLogo
};

