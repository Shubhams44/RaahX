import { z } from 'zod';
import { passwordSchema } from './authValidator.js';

const createFacultySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: passwordSchema,
  employeeId: z.string().trim().min(2).max(40),
  department: z.string().trim().min(2).max(60),
  designation: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(20).optional().default(''),
  assignedBatches: z.array(z.coerce.number().int().min(2000).max(2100)).optional().default([]),
  specialization: z.string().trim().max(150).optional().default('')
});

const assignStudentsSchema = z.object({
  studentIds: z.array(z.string()).optional().default([]),
  department: z.string().trim().optional(),
  graduationYear: z.coerce.number().int().optional()
});

const evaluateStudentSchema = z.object({
  mockInterviewScore: z.coerce.number().min(0).max(100).optional(),
  aptitudeScore: z.coerce.number().min(0).max(100).optional(),
  assessmentTitle: z.string().trim().max(150).optional(),
  facultyFeedback: z.string().trim().max(1000).optional(),
  recommendedByFaculty: z.boolean().optional()
});

export {
  createFacultySchema,
  assignStudentsSchema,
  evaluateStudentSchema
};

