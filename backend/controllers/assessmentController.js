import { Assessment, Student } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import ASSESSMENT_MODULES from '../services/assessmentBank.js';

/**
 * GET /api/assessments
 * Lists available assessment modules without exposing answer keys.
 */
const getAssessmentCatalog = asyncHandler(async (_req, res) => {
  const catalog = Object.values(ASSESSMENT_MODULES).map((mod) => ({
    category: mod.category,
    title: mod.title,
    description: mod.description,
    questionCount: mod.questions.length,
    questions: mod.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options
    }))
  }));

  return sendSuccess(res, {
    message: 'Assessment modules retrieved',
    data: catalog
  });
});

/**
 * POST /api/assessments/attempt
 * Grades submitted MCQ answers on the server, persists Assessment in MongoDB,
 * and recalculates Student.aptitudeAverageScore.
 */
const submitAssessmentAttempt = asyncHandler(async (req, res) => {
  const { category, answers } = req.body;
  const moduleData = ASSESSMENT_MODULES[category];

  if (!moduleData) {
    throw new ApiError(400, 'Invalid assessment category.');
  }

  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const answerMap = new Map(
    (answers || []).map((a) => [a.questionId, Number(a.selectedOption)])
  );

  let correctAnswers = 0;
  const responses = moduleData.questions.map((q) => {
    const selectedOption = answerMap.has(q.id) ? answerMap.get(q.id) : -1;
    const isCorrect = selectedOption === q.correctOption;
    if (isCorrect) correctAnswers += 1;
    return {
      questionId: q.id,
      selectedOption,
      isCorrect
    };
  });

  const totalQuestions = moduleData.questions.length;
  const assessment = await Assessment.create({
    studentId: student._id,
    title: moduleData.title,
    category: moduleData.category,
    totalQuestions,
    correctAnswers,
    score: correctAnswers,
    maxScore: totalQuestions,
    responses,
    completedAt: new Date()
  });

  const agg = await Assessment.aggregate([
    {
      $match: {
        studentId: student._id,
        category: { $in: ['aptitude', 'technical', 'coding'] }
      }
    },
    { $group: { _id: null, avg: { $avg: '$percentage' } } }
  ]);

  student.aptitudeAverageScore = Number((agg[0]?.avg ?? assessment.percentage).toFixed(2));
  await student.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Assessment submitted and scored',
    data: {
      assessment,
      aptitudeAverageScore: student.aptitudeAverageScore
    }
  });
});

/**
 * GET /api/assessments/my
 */
const getMyAssessments = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const assessments = await Assessment.find({ studentId: student._id })
    .populate('evaluatedBy', 'fullName designation')
    .sort({ completedAt: -1 })
    .limit(30);

  return sendSuccess(res, {
    message: 'Student assessments retrieved',
    data: assessments
  });
});

export { getAssessmentCatalog, submitAssessmentAttempt, getMyAssessments };

