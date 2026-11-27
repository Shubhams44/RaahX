import { z } from 'zod';
import { InstitutionSettings } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';

const updateInstitutionSchema = z.object({
  institutionName: z.string().trim().min(2).max(150).optional(),
  shortName: z.string().trim().max(40).optional(),
  affiliatedUniversity: z.string().trim().max(150).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  contactEmail: z.string().trim().email().or(z.literal('')).optional(),
  website: z.string().trim().max(250).optional(),
  departments: z.array(z.string().trim().min(1)).optional(),
  courses: z.array(z.string().trim().min(1)).optional(),
  activeAcademicYear: z.string().trim().max(20).optional(),
  placementPolicy: z
    .object({
      allowMultipleOffers: z.boolean().optional(),
      maxOffersPerStudent: z.coerce.number().int().min(1).max(10).optional(),
      dreamPackageThresholdLpa: z.coerce.number().min(0).optional()
    })
    .optional()
});

const getInstitutionSettings = asyncHandler(async (_req, res) => {
  let settings = await InstitutionSettings.findOne({ singletonKey: 'PRIMARY_INSTITUTION' });
  if (!settings) {
    settings = await InstitutionSettings.create({ singletonKey: 'PRIMARY_INSTITUTION' });
  }

  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');

  return sendSuccess(res, {
    message: 'Institution settings fetched',
    data: settings
  });
});

const updateInstitutionSettings = asyncHandler(async (req, res) => {
  const settings = await InstitutionSettings.findOneAndUpdate(
    { singletonKey: 'PRIMARY_INSTITUTION' },
    {
      $set: {
        ...req.body,
        updatedBy: req.user._id
      }
    },
    {
      new: true,
      upsert: true,
      runValidators: true
    }
  );

  return sendSuccess(res, {
    message: 'Institution settings updated',
    data: settings
  });
});

const uploadInstitutionLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a valid PNG, JPG, or WEBP logo image.');
  }

  const logoUrl = `/uploads/logos/${req.file.filename}`;
  const settings = await InstitutionSettings.findOneAndUpdate(
    { singletonKey: 'PRIMARY_INSTITUTION' },
    { $set: { logoUrl, updatedBy: req.user._id } },
    { new: true, upsert: true }
  );

  return sendSuccess(res, {
    message: 'Institution logo uploaded',
    data: settings
  });
});

export {
  updateInstitutionSchema,
  getInstitutionSettings,
  updateInstitutionSettings,
  uploadInstitutionLogo
};

