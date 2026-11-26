import bcrypt from 'bcryptjs';
import { User, Faculty, Student, Assessment } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createNotification } from '../services/notificationService.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/faculty
 * Admin lists all faculty members with assigned student counts.
 */
const getAllFaculty = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, ['createdAt', 'fullName']);
  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  if (req.query.search?.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ fullName: regex }, { employeeId: regex }, { department: regex }];
  }

  const [facultyList, total] = await Promise.all([
    Faculty.find(filter)
      .populate('userId', 'name email isActive lastLoginAt')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Faculty.countDocuments(filter)
  ]);

  const facultyIds = facultyList.map((f) => f._id);
  const counts = await Student.aggregate([
    { $match: { assignedFacultyId: { $in: facultyIds } } },
    { $group: { _id: '$assignedFacultyId', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const enriched = facultyList.map((f) => ({
    ...f.toObject(),
    assignedStudentsCount: countMap.get(String(f._id)) || 0
  }));

  return sendSuccess(res, {
    message: 'Faculty list retrieved',
    data: enriched,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * POST /api/faculty
 * Admin creates a faculty user + profile.
 */
const createFaculty = asyncHandler(async (req, res) => {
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
    role: 'faculty',
    isActive: true,
    isVerified: true
  });

  try {
    const faculty = await Faculty.create({
      userId: user._id,
      employeeId: payload.employeeId,
      fullName: payload.name,
      department: payload.department,
      designation: payload.designation,
      phone: payload.phone || '',
      assignedBatches: payload.assignedBatches || [],
      specialization: payload.specialization || ''
    });

    const populated = await Faculty.findById(faculty._id).populate('userId', 'name email isActive');
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Faculty member created successfully',
      data: populated
    });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }
});

/**
 * PATCH /api/faculty/:id/assign-students
 * Admin assigns students by explicit IDs or by department + optional graduationYear.
 */
const assignStudentsToFaculty = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);
  if (!faculty) {
    throw new ApiError(404, 'Faculty member not found.');
  }

  const { studentIds, department, graduationYear } = req.body;
  const studentFilter = {};

  if (Array.isArray(studentIds) && studentIds.length > 0) {
    studentFilter._id = { $in: studentIds };
  } else if (department) {
    studentFilter['academicDetails.department'] = department;
    if (graduationYear) {
      studentFilter['academicDetails.graduationYear'] = Number(graduationYear);
    }
  } else {
    throw new ApiError(400, 'Provide studentIds or department to assign students.');
  }

  const result = await Student.updateMany(studentFilter, {
    $set: { assignedFacultyId: faculty._id }
  });

  return sendSuccess(res, {
    message: `Assigned ${result.modifiedCount} student(s) to ${faculty.fullName}.`,
    data: { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount }
  });
});

/**
 * GET /api/faculty/assigned-students
 * Faculty retrieves their assigned students with search and filters.
 */
const getAssignedStudents = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findOne({ userId: req.user._id });
  if (!faculty) {
    throw new ApiError(404, 'Faculty profile not found.');
  }

  const { page, limit, skip, sort } = parsePagination(req.query, [
    'createdAt',
    'academicDetails.cgpa',
    'mockInterviewScore',
    'aptitudeAverageScore'
  ]);

  const filter = { assignedFacultyId: faculty._id };
  if (req.query.placementStatus) filter.placementStatus = req.query.placementStatus;
  if (req.query.graduationYear) {
    filter['academicDetails.graduationYear'] = Number(req.query.graduationYear);
  }
  if (req.query.search?.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { 'personalDetails.fullName': regex },
      { 'academicDetails.rollNumber': regex },
      { 'professionalDetails.technicalSkills': regex }
    ];
  }

  const [students, total] = await Promise.all([
    Student.find(filter)
      .populate('userId', 'name email isActive')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Student.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    message: 'Assigned students retrieved',
    data: students,
    meta: buildPaginationMeta(total, page, limit)
  });
});

/**
 * PATCH /api/faculty/students/:id/evaluation
 * Faculty updates mock interview score, aptitude score, feedback, or recommendation for an assigned student.
 */
const evaluateAssignedStudent = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findOne({ userId: req.user._id });
  if (!faculty) {
    throw new ApiError(404, 'Faculty profile not found.');
  }

  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student record not found.');
  }

  if (!student.assignedFacultyId || student.assignedFacultyId.toString() !== faculty._id.toString()) {
    throw new ApiError(403, 'Access denied. You can only evaluate students assigned to you.');
  }

  const {
    mockInterviewScore,
    aptitudeScore,
    assessmentTitle,
    facultyFeedback,
    recommendedByFaculty
  } = req.body;

  if (mockInterviewScore !== undefined) {
    student.mockInterviewScore = mockInterviewScore;
    await Assessment.create({
      studentId: student._id,
      title: assessmentTitle || 'Faculty Mock Interview Evaluation',
      category: 'mock_interview',
      score: mockInterviewScore,
      maxScore: 100,
      evaluatedBy: faculty._id,
      feedback: facultyFeedback || ''
    });
  }

  if (aptitudeScore !== undefined) {
    await Assessment.create({
      studentId: student._id,
      title: assessmentTitle || 'Faculty Recorded Aptitude Score',
      category: 'aptitude',
      score: aptitudeScore,
      maxScore: 100,
      evaluatedBy: faculty._id,
      feedback: facultyFeedback || ''
    });

    const aptitudeAgg = await Assessment.aggregate([
      { $match: { studentId: student._id, category: 'aptitude' } },
      { $group: { _id: null, avg: { $avg: '$percentage' } } }
    ]);
    student.aptitudeAverageScore = Number((aptitudeAgg[0]?.avg ?? aptitudeScore).toFixed(2));
  }

  if (facultyFeedback !== undefined) {
    student.facultyFeedback = facultyFeedback;
  }

  if (typeof recommendedByFaculty === 'boolean') {
    student.recommendedByFaculty = recommendedByFaculty;
  }

  await student.save();

  await createNotification({
    recipientId: student.userId,
    title: 'Faculty Evaluation Updated',
    message: `${faculty.fullName} updated your placement readiness evaluation${
      recommendedByFaculty ? ' and recommended you for placement drives' : ''
    }.`,
    type: 'system',
    relatedEntity: { model: 'Student', id: student._id }
  });

  const updated = await Student.findById(student._id).populate('userId', 'name email');

  return sendSuccess(res, {
    message: 'Student evaluation saved successfully',
    data: updated
  });
});

export {
  getAllFaculty,
  createFaculty,
  assignStudentsToFaculty,
  getAssignedStudents,
  evaluateAssignedStudent
};

