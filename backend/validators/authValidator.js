import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const studentRegisterSchema = z.object({
  role: z.literal('student'),
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: passwordSchema,
  phone: z.string().trim().max(20).optional().default(''),
  institutionName: z.string().trim().max(150).optional().default(''),
  affiliatedUniversity: z.string().trim().max(150).optional().default(''),
  enrollmentNumber: z.string().trim().min(2, 'Enrollment number is required').max(50),
  rollNumber: z.string().trim().min(2, 'Roll number is required').max(50),
  course: z.string().trim().min(2, 'Course is required').max(60),
  department: z.string().trim().min(2, 'Department is required').max(60),
  currentSemester: z.coerce.number().int().min(1).max(12).optional().default(1),
  graduationYear: z.coerce.number().int().min(2000).max(2100),
  cgpa: z.coerce.number().min(0).max(10).optional().default(0)
});

const companyRegisterSchema = z.object({
  role: z.literal('company'),
  name: z.string().trim().min(2, 'Contact name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid account email is required').toLowerCase(),
  password: passwordSchema,
  companyName: z.string().trim().min(2, 'Company name is required').max(150),
  companyEmail: z.string().trim().email('Valid company email is required').toLowerCase(),
  industry: z.string().trim().min(2, 'Industry is required').max(100),
  website: z.string().trim().max(250).optional().default(''),
  headquarters: z.string().trim().max(150).optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
  hrContactName: z.string().trim().max(100).optional().default(''),
  hrContactPhone: z.string().trim().max(20).optional().default(''),
  hrContactDesignation: z.string().trim().max(100).optional().default('')
});

// Explicitly blocks self-registration as admin or faculty
const registerSchema = z.discriminatedUnion('role', [
  studentRegisterSchema,
  companyRegisterSchema
]);

const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required')
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase()
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Valid reset token is required'),
  password: passwordSchema
});

export {
  passwordSchema,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema
};

