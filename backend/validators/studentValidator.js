import { z } from 'zod';

const projectItemSchema = z.object({
  title: z.string().trim().min(1, 'Project title is required').max(120),
  description: z.string().trim().max(1000).optional().default(''),
  techStack: z.array(z.string().trim()).optional().default([]),
  repoUrl: z.string().trim().max(300).optional().default(''),
  liveUrl: z.string().trim().max(300).optional().default('')
});

const internshipItemSchema = z.object({
  company: z.string().trim().min(1, 'Company is required').max(120),
  role: z.string().trim().min(1, 'Role is required').max(120),
  duration: z.string().trim().max(80).optional().default(''),
  description: z.string().trim().max(1000).optional().default('')
});

const certificationItemSchema = z.object({
  name: z.string().trim().min(1, 'Certification name is required').max(150),
  issuer: z.string().trim().max(120).optional().default(''),
  issuedDate: z.string().optional().nullable(),
  credentialUrl: z.string().trim().max(300).optional().default('')
});

const studentSelfUpdateSchema = z.object({
  personalDetails: z
    .object({
      fullName: z.string().trim().min(2).max(100).optional(),
      phone: z.string().trim().max(20).optional(),
      dob: z.string().optional().nullable(),
      address: z.string().trim().max(500).optional()
    })
    .optional(),
  academicDetails: z
    .object({
      institutionName: z.string().trim().max(150).optional(),
      affiliatedUniversity: z.string().trim().max(150).optional(),
      course: z.string().trim().min(1).max(60).optional(),
      department: z.string().trim().min(1).max(60).optional(),
      currentSemester: z.coerce.number().int().min(1).max(12).optional(),
      graduationYear: z.coerce.number().int().min(2000).max(2100).optional(),
      tenthPercentage: z.coerce.number().min(0).max(100).optional(),
      twelvePercentage: z.coerce.number().min(0).max(100).optional(),
      diplomaPercentage: z.coerce.number().min(0).max(100).nullable().optional(),
      cgpa: z.coerce.number().min(0).max(10).optional(),
      activeBacklogs: z.coerce.number().int().min(0).optional(),
      historyOfBacklogs: z.coerce.number().int().min(0).optional()
    })
    .optional(),
  professionalDetails: z
    .object({
      technicalSkills: z.array(z.string().trim().min(1)).optional(),
      programmingLanguages: z.array(z.string().trim().min(1)).optional(),
      projects: z.array(projectItemSchema).optional(),
      internships: z.array(internshipItemSchema).optional(),
      certifications: z.array(certificationItemSchema).optional(),
      achievements: z.array(z.string().trim().min(1)).optional(),
      linkedin: z.string().trim().max(300).optional(),
      github: z.string().trim().max(300).optional(),
      portfolio: z.string().trim().max(300).optional()
    })
    .optional()
});

export { studentSelfUpdateSchema };

