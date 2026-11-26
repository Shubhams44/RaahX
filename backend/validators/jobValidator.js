import { z } from 'zod';

const createJobSchema = z.object({
  companyId: z.string().optional(), // Used only when Admin creates a job on behalf of a company
  title: z.string().trim().min(2, 'Job title is required').max(150),
  jobType: z.enum(['full_time', 'internship', 'ppo']).default('full_time'),
  description: z.string().trim().min(10, 'Job description must be at least 10 characters').max(5000),
  responsibilities: z.array(z.string().trim().min(1)).optional().default([]),
  requiredSkills: z.array(z.string().trim().min(1)).optional().default([]),
  packageLpa: z
    .object({
      min: z.coerce.number().min(0).default(0),
      max: z.coerce.number().min(0).default(0)
    })
    .optional()
    .default({ min: 0, max: 0 }),
  stipendMonthly: z.coerce.number().min(0).optional().default(0),
  location: z.string().trim().min(2, 'Location is required').max(120),
  workMode: z.enum(['onsite', 'hybrid', 'remote']).default('onsite'),
  openingsCount: z.coerce.number().int().min(1).default(1),
  eligibility: z
    .object({
      minCgpa: z.coerce.number().min(0).max(10).default(0),
      maxActiveBacklogs: z.coerce.number().int().min(0).default(0),
      allowHistoryBacklogs: z.boolean().default(true),
      eligibleDepartments: z.array(z.string().trim().min(1)).optional().default([]),
      eligibleCourses: z.array(z.string().trim().min(1)).optional().default([]),
      graduationYears: z.array(z.coerce.number().int().min(2000).max(2100)).optional().default([]),
      minTenthPercentage: z.coerce.number().min(0).max(100).optional().default(0),
      minTwelvePercentage: z.coerce.number().min(0).max(100).optional().default(0)
    })
    .optional()
    .default({}),
  applicationDeadline: z.string().min(1, 'Application deadline is required'),
  status: z.enum(['draft', 'active', 'closed']).optional().default('active')
});

const updateJobSchema = createJobSchema.partial();

const jobApprovalSchema = z.object({
  approvalStatus: z.enum(['pending', 'approved', 'rejected'])
});

const updateApplicationStatusSchema = z.object({
  status: z.enum([
    'applied',
    'under_review',
    'shortlisted',
    'assessment',
    'interview_scheduled',
    'selected',
    'rejected'
  ]),
  note: z.string().trim().max(500).optional().default(''),
  offeredPackageLpa: z.coerce.number().min(0).optional().nullable(),
  offerDetails: z.string().trim().max(1000).optional().default('')
});

export {
  createJobSchema,
  updateJobSchema,
  jobApprovalSchema,
  updateApplicationStatusSchema
};

