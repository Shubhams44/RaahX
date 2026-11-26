import { Interview, Application, Company, Student, User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createNotification } from '../services/notificationService.js';
import { sendInterviewScheduledEmail } from '../services/emailService.js';

/**
 * POST /api/interviews
 * Admin or owner Company schedules an interview round for an application.
 */
const scheduleInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    roundNumber,
    roundName,
    roundType,
    scheduledDate,
    scheduledTime,
    durationMinutes,
    mode,
    venueOrLink,
    interviewerName
  } = req.body;

  const application = await Application.findById(applicationId)
    .populate('studentId')
    .populate('jobId', 'title')
    .populate('companyId');

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (req.user.role === 'company') {
    if (application.companyId.userId.toString() !== req.user._id.toString()) {
      throw new ApiError(
        403,
        'Access denied. You can only schedule interviews for your own company applications.'
      );
    }
  }

  if (['withdrawn', 'rejected'].includes(application.status)) {
    throw new ApiError(
      400,
      `Cannot schedule interview for a "${application.status}" application.`
    );
  }

  const interview = await Interview.create({
    applicationId: application._id,
    studentId: application.studentId._id,
    companyId: application.companyId._id,
    jobId: application.jobId._id,
    roundNumber,
    roundName,
    roundType,
    scheduledDate: new Date(scheduledDate),
    scheduledTime,
    durationMinutes,
    mode,
    venueOrLink,
    interviewerName: interviewerName || '',
    scheduledBy: req.user._id
  });

  if (application.status !== 'selected') {
    application.status = 'interview_scheduled';
    application.statusHistory.push({
      status: 'interview_scheduled',
      changedBy: req.user._id,
      note: `Round ${roundNumber}: ${roundName} scheduled on ${new Date(scheduledDate).toDateString()} at ${scheduledTime}`,
      changedAt: new Date()
    });
    await application.save();
  }

  await createNotification({
    recipientId: application.studentId.userId,
    title: `Interview Scheduled: ${application.companyId.companyName}`,
    message: `${roundName} for ${application.jobId.title} on ${new Date(scheduledDate).toDateString()} at ${scheduledTime} (${mode}).`,
    type: 'interview',
    relatedEntity: { model: 'Interview', id: interview._id }
  });

  const studentUser = await User.findById(application.studentId.userId).select('email');
  if (studentUser?.email) {
    await sendInterviewScheduledEmail({
      to: studentUser.email,
      studentName: application.studentId.personalDetails?.fullName || 'Student',
      companyName: application.companyId.companyName,
      jobTitle: application.jobId.title,
      roundName,
      scheduledDate,
      scheduledTime,
      mode,
      venueOrLink
    }).catch(() => {});
  }

  const populated = await Interview.findById(interview._id)
    .populate('studentId', 'personalDetails.fullName academicDetails.rollNumber academicDetails.department')
    .populate('companyId', 'companyName')
    .populate('jobId', 'title');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Interview scheduled successfully',
    data: populated
  });
});

/**
 * GET /api/interviews
 * Admin sees all interviews; Company sees strictly its own interviews.
 */
const getInterviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, ['scheduledDate', 'createdAt']);
  const filter = {};

  if (req.user.role === 'company') {
    const myCompany = await Company.findOne({ userId: req.user._id });
    if (!myCompany) {
      throw new ApiError(404, 'Company profile not found.');
    }
    filter.companyId = myCompany._id;
  }

  if (req.query.result) filter.result = req.query.result;
  if (req.query.roundType) filter.roundType = req.query.roundType;
  if (req.query.jobId) filter.jobId = req.query.jobId;

  const [interviews, total] = await Promise.all([
    Interview.find(filter)
      .populate({
        path: 'studentId',
        select: 'personalDetails.fullName academicDetails.rollNumber academicDetails.department userId',
        populate: { path: 'userId', select: 'email' }
      })
      .populate('companyId', 'companyName')
      .populate('jobId', 'title')
      .sort({ scheduledDate: 1, roundNumber: 1 })
      .skip(skip)
      .limit(limit),
    Interview.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    message: 'Interviews retrieved successfully',
    data: interviews,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * GET /api/interviews/my
 * Student retrieves all scheduled interviews for their account.
 */
const getMyInterviews = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const interviews = await Interview.find({ studentId: student._id })
    .populate('companyId', 'companyName logoUrl industry')
    .populate('jobId', 'title location workMode')
    .sort({ scheduledDate: 1, roundNumber: 1 });

  return sendSuccess(res, {
    message: 'Student interviews retrieved',
    data: interviews
  });
});

/**
 * PUT /api/interviews/:id
 * Admin or owner Company updates schedule or records round result/feedback.
 */
const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id)
    .populate('studentId', 'userId personalDetails.fullName')
    .populate('companyId', 'companyName userId')
    .populate('jobId', 'title');

  if (!interview) {
    throw new ApiError(404, 'Interview record not found.');
  }

  if (req.user.role === 'company') {
    if (interview.companyId.userId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only update your own interviews.');
    }
  }

  const fields = [
    'roundName',
    'roundType',
    'scheduledTime',
    'durationMinutes',
    'mode',
    'venueOrLink',
    'interviewerName',
    'result',
    'feedback'
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      interview[f] = req.body[f];
    }
  });
  if (req.body.scheduledDate) {
    interview.scheduledDate = new Date(req.body.scheduledDate);
  }

  await interview.save();

  await createNotification({
    recipientId: interview.studentId.userId,
    title: `Interview Update: ${interview.companyId.companyName}`,
    message: `${interview.roundName} (${interview.jobId.title}) updated — Status: ${interview.result.toUpperCase()}.`,
    type: 'interview',
    relatedEntity: { model: 'Interview', id: interview._id }
  });

  return sendSuccess(res, {
    message: 'Interview updated successfully',
    data: interview
  });
});

/**
 * DELETE /api/interviews/:id
 */
const deleteInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id)
    .populate('studentId', 'userId')
    .populate('companyId', 'companyName userId')
    .populate('jobId', 'title');

  if (!interview) {
    throw new ApiError(404, 'Interview record not found.');
  }

  if (req.user.role === 'company') {
    if (interview.companyId.userId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only cancel your own interviews.');
    }
  }

  await Interview.findByIdAndDelete(interview._id);

  await createNotification({
    recipientId: interview.studentId.userId,
    title: 'Interview Cancelled',
    message: `${interview.roundName} for ${interview.jobId.title} at ${interview.companyId.companyName} was cancelled.`,
    type: 'interview'
  });

  return sendSuccess(res, {
    message: 'Interview cancelled successfully'
  });
});

export {
  scheduleInterview,
  getInterviews,
  getMyInterviews,
  updateInterview,
  deleteInterview
};

