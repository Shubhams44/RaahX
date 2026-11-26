import { z } from 'zod';

const createInterviewSchema = z.object({
  applicationId: z.string().min(10, 'Valid applicationId is required'),
  roundNumber: z.coerce.number().int().min(1).default(1),
  roundName: z.string().trim().min(2, 'Round name is required').max(120),
  roundType: z.enum(['aptitude', 'technical', 'gd', 'managerial', 'hr']),
  scheduledDate: z.string().min(1, 'Scheduled date is required'),
  scheduledTime: z.string().trim().min(2, 'Scheduled time is required').max(40),
  durationMinutes: z.coerce.number().int().min(10).max(480).default(45),
  mode: z.enum(['online', 'offline']).default('online'),
  venueOrLink: z.string().trim().min(2, 'Venue or meeting link is required').max(500),
  interviewerName: z.string().trim().max(120).optional().default('')
});

const updateInterviewSchema = z.object({
  roundName: z.string().trim().min(2).max(120).optional(),
  roundType: z.enum(['aptitude', 'technical', 'gd', 'managerial', 'hr']).optional(),
  scheduledDate: z.string().optional(),
  scheduledTime: z.string().trim().min(2).max(40).optional(),
  durationMinutes: z.coerce.number().int().min(10).max(480).optional(),
  mode: z.enum(['online', 'offline']).optional(),
  venueOrLink: z.string().trim().min(2).max(500).optional(),
  interviewerName: z.string().trim().max(120).optional(),
  result: z.enum(['pending', 'cleared', 'failed', 'rescheduled', 'absent']).optional(),
  feedback: z.string().trim().max(1000).optional()
});

export { createInterviewSchema, updateInterviewSchema };

