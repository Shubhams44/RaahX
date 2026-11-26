import { z } from 'zod';
import { passwordSchema } from './authValidator.js';

const adminCreateStudentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: passwordSchema,
  phone: z.string().trim().max(20).optional().default(''),
  institutionName: z.string().trim().max(150).optional().default(''),
  affiliatedUniversity: z.string().trim().max(150).optional().default(''),
  enrollmentNumber: z.string().trim().min(2).max(50),
  rollNumber: z.string().trim().min(2).max(50),
  course: z.string().trim().min(2).max(60),
  department: z.string().trim().min(2).max(60),
  currentSemester: z.coerce.number().int().min(1).max(12).optional().default(1),
  graduationYear: z.coerce.number().int().min(2000).max(2100),
  cgpa: z.coerce.number().min(0).max(10).optional().default(0),
  activeBacklogs: z.coerce.number().int().min(0).optional().default(0),
  historyOfBacklogs: z.coerce.number().int().min(0).optional().default(0),
  isVerifiedByAdmin: z.boolean().optional().default(true)
});

const adminUpdateStudentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
  phone: z.string().trim().max(20).optional(),
  dob: z.string().optional().nullable(),
  address: z.string().trim().max(500).optional(),
  institutionName: z.string().trim().max(150).optional(),
  affiliatedUniversity: z.string().trim().max(150).optional(),
  course: z.string().trim().min(2).max(60).optional(),
  department: z.string().trim().min(2).max(60).optional(),
  currentSemester: z.coerce.number().int().min(1).max(12).optional(),
  graduationYear: z.coerce.number().int().min(2000).max(2100).optional(),
  tenthPercentage: z.coerce.number().min(0).max(100).optional(),
  twelvePercentage: z.coerce.number().min(0).max(100).optional(),
  diplomaPercentage: z.coerce.number().min(0).max(100).nullable().optional(),
  cgpa: z.coerce.number().min(0).max(10).optional(),
  activeBacklogs: z.coerce.number().int().min(0).optional(),
  historyOfBacklogs: z.coerce.number().int().min(0).optional(),
  placementStatus: z.enum(['unplaced', 'placed', 'opted_out']).optional(),
  isVerifiedByAdmin: z.boolean().optional()
});

const adminCreateCompanySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: passwordSchema,
  companyName: z.string().trim().min(2).max(150),
  companyEmail: z.string().trim().email().toLowerCase(),
  industry: z.string().trim().min(2).max(100),
  website: z.string().trim().max(250).optional().default(''),
  headquarters: z.string().trim().max(150).optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
  hrContactName: z.string().trim().max(100).optional().default(''),
  hrContactPhone: z.string().trim().max(20).optional().default(''),
  hrContactDesignation: z.string().trim().max(100).optional().default(''),
  approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional().default('approved')
});

const updateCompanySchema = z.object({
  companyName: z.string().trim().min(2).max(150).optional(),
  industry: z.string().trim().min(2).max(100).optional(),
  website: z.string().trim().max(250).optional(),
  headquarters: z.string().trim().max(150).optional(),
  description: z.string().trim().max(2000).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  hrContact: z
    .object({
      name: z.string().trim().max(100).optional(),
      phone: z.string().trim().max(20).optional(),
      designation: z.string().trim().max(100).optional()
    })
    .optional()
});

const companyApprovalSchema = z.object({
  approvalStatus: z.enum(['approved', 'rejected', 'pending']),
  rejectionReason: z.string().trim().max(500).optional().default('')
});

const announcementSchema = z.object({
  title: z.string().trim().min(3).max(200),
  content: z.string().trim().min(5).max(5000),
  targetRoles: z.array(z.enum(['all', 'student', 'company', 'faculty'])).min(1).default(['all']),
  targetDepartments: z.array(z.string().trim()).optional().default([]),
  priority: z.enum(['normal', 'high', 'urgent']).optional().default('normal'),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true)
});

export {
  adminCreateStudentSchema,
  adminUpdateStudentSchema,
  adminCreateCompanySchema,
  updateCompanySchema,
  companyApprovalSchema,
  announcementSchema
};

