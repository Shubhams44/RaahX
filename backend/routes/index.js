import express from 'express';
import mongoose from 'mongoose';
import sendSuccess from '../utils/apiResponse.js';
import authRoutes from './authRoutes.js';
import institutionRoutes from './institutionRoutes.js';
import studentRoutes from './studentRoutes.js';
import companyRoutes from './companyRoutes.js';
import announcementRoutes from './announcementRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import jobRoutes from './jobRoutes.js';
import applicationRoutes from './applicationRoutes.js';
import facultyRoutes from './facultyRoutes.js';
import interviewRoutes from './interviewRoutes.js';
import assessmentRoutes from './assessmentRoutes.js';

const router = express.Router();

router.get('/', (_req, res) => {
  return sendSuccess(res, {
    message: 'RaahX REST API v1 is operational',
    data: {
      service: 'RaahX Placement Platform API',
      version: '1.0.0',
      database: mongoose.connection.name || 'smart_placement_tracker'
    }
  });
});

router.get('/health', (_req, res) => {
  const readyStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  const state = mongoose.connection.readyState;

  return res.status(state === 1 ? 200 : 503).json({
    success: state === 1,
    service: 'RaahX API',
    database: {
      status: readyStateMap[state] || 'unknown',
      name: mongoose.connection.name || null,
      host: mongoose.connection.host || null
    },
    timestamp: new Date().toISOString()
  });
});

router.use('/auth', authRoutes);
router.use('/institution', institutionRoutes);
router.use('/students', studentRoutes);
router.use('/companies', companyRoutes);
router.use('/announcements', announcementRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/jobs', jobRoutes);
router.use('/applications', applicationRoutes);
router.use('/faculty', facultyRoutes);
router.use('/interviews', interviewRoutes);
router.use('/assessments', assessmentRoutes);

export default router;

