import {
  Student,
  Company,
  Faculty,
  Job,
  Application,
  Interview,
  PlacementRecord,
  InstitutionSettings
} from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import {
  computeMedian,
  buildCsvString,
  generatePdfReportBuffer
} from '../services/reportService.js';
import { calculateReadinessScore } from '../services/readinessService.js';

/**
 * GET /api/analytics/admin
 * Dynamically computes all Admin/TPO overview statistics from MongoDB collections.
 */
const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalStudents,
    placedStudents,
    unplacedStudents,
    verifiedStudents,
    totalCompanies,
    approvedCompanies,
    pendingCompanies,
    activeJobs,
    totalApplications,
    packageStats,
    allPackages,
    departmentPlacements,
    companyRecruitment,
    yearlyPlacements,
    applicationOutcomes,
    applicationTrends
  ] = await Promise.all([
    Student.countDocuments(),
    Student.countDocuments({ placementStatus: 'placed' }),
    Student.countDocuments({ placementStatus: 'unplaced' }),
    Student.countDocuments({ isVerifiedByAdmin: true }),
    Company.countDocuments(),
    Company.countDocuments({ approvalStatus: 'approved' }),
    Company.countDocuments({ approvalStatus: 'pending' }),
    Job.countDocuments({ status: 'active', approvalStatus: 'approved' }),
    Application.countDocuments(),
    PlacementRecord.aggregate([
      {
        $group: {
          _id: null,
          averagePackageLpa: { $avg: '$packageLpa' },
          highestPackageLpa: { $max: '$packageLpa' },
          totalOffers: { $sum: 1 }
        }
      }
    ]),
    PlacementRecord.find().select('packageLpa -_id').lean(),
    Student.aggregate([
      {
        $group: {
          _id: '$academicDetails.department',
          total: { $sum: 1 },
          placed: {
            $sum: { $cond: [{ $eq: ['$placementStatus', 'placed'] }, 1, 0] }
          },
          avgPackageLpa: {
            $avg: {
              $cond: [{ $gt: ['$highestPackageLpa', 0] }, '$highestPackageLpa', null]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    PlacementRecord.aggregate([
      {
        $group: {
          _id: '$companyId',
          hiredCount: { $sum: 1 },
          avgPackageLpa: { $avg: '$packageLpa' },
          highestPackageLpa: { $max: '$packageLpa' }
        }
      },
      {
        $lookup: {
          from: 'companies',
          localField: '_id',
          foreignField: '_id',
          as: 'company'
        }
      },
      { $unwind: '$company' },
      { $sort: { hiredCount: -1 } },
      { $limit: 15 }
    ]),
    Student.aggregate([
      {
        $group: {
          _id: '$academicDetails.graduationYear',
          total: { $sum: 1 },
          placed: {
            $sum: { $cond: [{ $eq: ['$placementStatus', 'placed'] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Application.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          applications: { $sum: 1 },
          selected: {
            $sum: { $cond: [{ $eq: ['$status', 'selected'] }, 1, 0] }
          }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 }
    ])
  ]);

  const placementPercentage =
    totalStudents > 0 ? Number(((placedStudents / totalStudents) * 100).toFixed(1)) : 0;

  const pkg = packageStats[0] || {
    averagePackageLpa: 0,
    highestPackageLpa: 0,
    totalOffers: 0
  };
  const medianPackageLpa = computeMedian(allPackages.map((p) => p.packageLpa || 0));

  const outcomeMap = new Map(applicationOutcomes.map((o) => [o._id, o.count]));
  const selectedCount = outcomeMap.get('selected') || 0;
  const rejectedCount = outcomeMap.get('rejected') || 0;
  const withdrawnCount = outcomeMap.get('withdrawn') || 0;
  const inProgressCount = totalApplications - selectedCount - rejectedCount - withdrawnCount;

  return sendSuccess(res, {
    message: 'Admin placement analytics retrieved',
    data: {
      overview: {
        totalStudents,
        placedStudents,
        unplacedStudents,
        verifiedStudents,
        totalCompanies,
        approvedCompanies,
        pendingCompanies,
        totalJobOpenings: activeJobs,
        totalApplications,
        placementPercentage,
        averagePackageLpa: Number((pkg.averagePackageLpa || 0).toFixed(2)),
        highestPackageLpa: Number((pkg.highestPackageLpa || 0).toFixed(2)),
        medianPackageLpa,
        totalOffers: pkg.totalOffers || 0
      },
      departmentPlacements: departmentPlacements.map((d) => ({
        department: d._id || 'Unassigned',
        total: d.total,
        placed: d.placed,
        placementRate: d.total > 0 ? Number(((d.placed / d.total) * 100).toFixed(1)) : 0,
        avgPackageLpa: Number((d.avgPackageLpa || 0).toFixed(2))
      })),
      companyRecruitment: companyRecruitment.map((c) => ({
        companyName: c.company.companyName,
        industry: c.company.industry,
        hiredCount: c.hiredCount,
        avgPackageLpa: Number((c.avgPackageLpa || 0).toFixed(2)),
        highestPackageLpa: Number((c.highestPackageLpa || 0).toFixed(2))
      })),
      yearlyPlacements: yearlyPlacements.map((y) => ({
        year: String(y._id),
        total: y.total,
        placed: y.placed,
        placementRate: y.total > 0 ? Number(((y.placed / y.total) * 100).toFixed(1)) : 0
      })),
      selectedVsRejected: [
        { name: 'Selected', value: selectedCount },
        { name: 'Rejected', value: rejectedCount },
        { name: 'In Progress', value: Math.max(0, inProgressCount) },
        { name: 'Withdrawn', value: withdrawnCount }
      ],
      applicationTrends: applicationTrends.map((t) => ({
        period: `${t._id.year}-${String(t._id.month).padStart(2, '0')}`,
        applications: t.applications,
        selected: t.selected
      }))
    }
  });
});

export { getAdminAnalytics };

/**
 * GET /api/analytics/student
 * Live MongoDB overview metrics for the authenticated student.
 */
const getStudentAnalytics = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const [
    availableJobs,
    applicationsSubmitted,
    underReview,
    shortlisted,
    interviewsScheduled,
    selected,
    placementHistory
  ] = await Promise.all([
    Job.countDocuments({
      status: 'active',
      approvalStatus: 'approved',
      applicationDeadline: { $gte: new Date() }
    }),
    Application.countDocuments({ studentId: student._id, status: { $ne: 'withdrawn' } }),
    Application.countDocuments({ studentId: student._id, status: 'under_review' }),
    Application.countDocuments({ studentId: student._id, status: 'shortlisted' }),
    Interview.countDocuments({
      studentId: student._id,
      result: { $in: ['pending', 'rescheduled'] }
    }),
    Application.countDocuments({ studentId: student._id, status: 'selected' }),
    PlacementRecord.find({ studentId: student._id })
      .populate('companyId', 'companyName logoUrl industry')
      .sort({ recordedAt: -1 })
  ]);

  return sendSuccess(res, {
    message: 'Student analytics retrieved',
    data: {
      overview: {
        availableJobs,
        applicationsSubmitted,
        underReview,
        shortlisted,
        interviewsScheduled,
        selected,
        profileCompletion: student.profileCompletion,
        mockInterviewScore: student.mockInterviewScore,
        aptitudeAverageScore: student.aptitudeAverageScore
      },
      readiness: calculateReadinessScore(student),
      placementHistory
    }
  });
});

export { getStudentAnalytics };

/**
 * GET /api/analytics/company
 * Scoped strictly to the authenticated recruiter's companyId.
 */
const getCompanyAnalytics = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ userId: req.user._id });
  if (!company) {
    throw new ApiError(404, 'Company profile not found.');
  }

  const [
    totalJobs,
    activeJobs,
    totalApplications,
    shortlistedCandidates,
    scheduledInterviews,
    selectedCandidates
  ] = await Promise.all([
    Job.countDocuments({ companyId: company._id }),
    Job.countDocuments({ companyId: company._id, status: 'active' }),
    Application.countDocuments({ companyId: company._id, status: { $ne: 'withdrawn' } }),
    Application.countDocuments({ companyId: company._id, status: 'shortlisted' }),
    Interview.countDocuments({
      companyId: company._id,
      result: { $in: ['pending', 'rescheduled'] }
    }),
    Application.countDocuments({ companyId: company._id, status: 'selected' })
  ]);

  return sendSuccess(res, {
    message: 'Company analytics retrieved',
    data: {
      overview: {
        totalJobs,
        activeJobs,
        totalApplications,
        shortlistedCandidates,
        scheduledInterviews,
        selectedCandidates
      }
    }
  });
});

export { getCompanyAnalytics };

/**
 * GET /api/analytics/faculty
 * Computes assigned student KPIs and department performance from MongoDB.
 */
const getFacultyAnalytics = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findOne({ userId: req.user._id });
  if (!faculty) {
    throw new ApiError(404, 'Faculty profile not found.');
  }

  const assignedMatch = { assignedFacultyId: faculty._id };
  const deptMatch = { 'academicDetails.department': faculty.department };

  const [
    assignedStudents,
    eligibleStudents,
    placedStudents,
    unplacedStudents,
    assignedStatsAgg,
    departmentBatchBreakdown
  ] = await Promise.all([
    Student.countDocuments(assignedMatch),
    Student.countDocuments({
      ...assignedMatch,
      isVerifiedByAdmin: true,
      'academicDetails.activeBacklogs': 0
    }),
    Student.countDocuments({ ...assignedMatch, placementStatus: 'placed' }),
    Student.countDocuments({ ...assignedMatch, placementStatus: 'unplaced' }),
    Student.aggregate([
      { $match: assignedMatch },
      {
        $group: {
          _id: null,
          averageCgpa: { $avg: '$academicDetails.cgpa' },
          averageAptitude: { $avg: '$aptitudeAverageScore' },
          averageMockInterview: { $avg: '$mockInterviewScore' }
        }
      }
    ]),
    Student.aggregate([
      { $match: deptMatch },
      {
        $group: {
          _id: '$academicDetails.graduationYear',
          total: { $sum: 1 },
          placed: {
            $sum: { $cond: [{ $eq: ['$placementStatus', 'placed'] }, 1, 0] }
          },
          avgCgpa: { $avg: '$academicDetails.cgpa' }
        }
      },
      { $sort: { _id: 1 } }
    ])
  ]);

  const stats = assignedStatsAgg[0] || {
    averageCgpa: 0,
    averageAptitude: 0,
    averageMockInterview: 0
  };

  return sendSuccess(res, {
    message: 'Faculty analytics retrieved',
    data: {
      overview: {
        assignedStudents,
        eligibleStudents,
        placedStudents,
        unplacedStudents,
        averageCgpa: Number((stats.averageCgpa || 0).toFixed(2)),
        aptitudePerformance: Number((stats.averageAptitude || 0).toFixed(1)),
        mockInterviewAverage: Number((stats.averageMockInterview || 0).toFixed(1))
      },
      department: faculty.department,
      departmentPerformance: departmentBatchBreakdown.map((row) => ({
        graduationYear: String(row._id),
        total: row.total,
        placed: row.placed,
        avgCgpa: Number((row.avgCgpa || 0).toFixed(2))
      }))
    }
  });
});

export { getFacultyAnalytics };

/**
 * GET /api/analytics/export?type=company|department|yearly&format=csv|pdf
 * Exports institutional placement reports directly from MongoDB aggregations.
 */
const exportPlacementReport = asyncHandler(async (req, res) => {
  const type = ['company', 'department', 'yearly'].includes(req.query.type)
    ? req.query.type
    : 'department';
  const format = req.query.format === 'pdf' ? 'pdf' : 'csv';

  const settings = await InstitutionSettings.findOne({ singletonKey: 'PRIMARY_INSTITUTION' });
  const institutionName = settings?.institutionName || 'Institution Placement Cell';

  let reportTitle = 'Department-Wise Placement Report';
  let headers = [];
  let rows = [];

  if (type === 'company') {
    reportTitle = 'Company-Wise Recruitment Report';
    headers = ['Company', 'Industry', 'Offers Made', 'Avg Package (LPA)', 'Highest Package (LPA)'];
    const data = await PlacementRecord.aggregate([
      {
        $group: {
          _id: '$companyId',
          hiredCount: { $sum: 1 },
          avgPkg: { $avg: '$packageLpa' },
          maxPkg: { $max: '$packageLpa' }
        }
      },
      {
        $lookup: {
          from: 'companies',
          localField: '_id',
          foreignField: '_id',
          as: 'company'
        }
      },
      { $unwind: '$company' },
      { $sort: { hiredCount: -1 } }
    ]);
    rows = data.map((c) => [
      c.company.companyName,
      c.company.industry,
      c.hiredCount,
      Number((c.avgPkg || 0).toFixed(2)),
      Number((c.maxPkg || 0).toFixed(2))
    ]);
  } else if (type === 'yearly') {
    reportTitle = 'Yearly Placement Report';
    headers = ['Graduation Year', 'Total Students', 'Placed Students', 'Placement %'];
    const data = await Student.aggregate([
      {
        $group: {
          _id: '$academicDetails.graduationYear',
          total: { $sum: 1 },
          placed: { $sum: { $cond: [{ $eq: ['$placementStatus', 'placed'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    rows = data.map((y) => [
      y._id,
      y.total,
      y.placed,
      y.total > 0 ? `${((y.placed / y.total) * 100).toFixed(1)}%` : '0%'
    ]);
  } else {
    headers = ['Department', 'Total Students', 'Placed Students', 'Placement %', 'Avg Package (LPA)'];
    const data = await Student.aggregate([
      {
        $group: {
          _id: '$academicDetails.department',
          total: { $sum: 1 },
          placed: { $sum: { $cond: [{ $eq: ['$placementStatus', 'placed'] }, 1, 0] } },
          avgPkg: {
            $avg: { $cond: [{ $gt: ['$highestPackageLpa', 0] }, '$highestPackageLpa', null] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    rows = data.map((d) => [
      d._id || 'Unassigned',
      d.total,
      d.placed,
      d.total > 0 ? `${((d.placed / d.total) * 100).toFixed(1)}%` : '0%',
      Number((d.avgPkg || 0).toFixed(2))
    ]);
  }

  if (format === 'csv') {
    const csv = buildCsvString(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="raahx-${type}-report.csv"`);
    return res.status(200).send(csv);
  }

  const [totalStudents, placedStudents, allPackages] = await Promise.all([
    Student.countDocuments(),
    Student.countDocuments({ placementStatus: 'placed' }),
    PlacementRecord.find().select('packageLpa -_id').lean()
  ]);

  const packageValues = allPackages.map((p) => p.packageLpa || 0);
  const avgPkg = packageValues.length
    ? (packageValues.reduce((a, b) => a + b, 0) / packageValues.length).toFixed(2)
    : '0.00';
  const maxPkg = packageValues.length ? Math.max(...packageValues).toFixed(2) : '0.00';

  const pdfBuffer = await generatePdfReportBuffer({
    institutionName,
    reportTitle,
    summaryMetrics: [
      { label: 'Total Students', value: totalStudents },
      { label: 'Total Placed Students', value: placedStudents },
      {
        label: 'Placement Percentage',
        value: totalStudents > 0 ? `${((placedStudents / totalStudents) * 100).toFixed(1)}%` : '0%'
      },
      { label: 'Average Package', value: `${avgPkg} LPA` },
      { label: 'Median Package', value: `${computeMedian(packageValues)} LPA` },
      { label: 'Highest Package', value: `${maxPkg} LPA` }
    ],
    headers,
    rows
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="raahx-${type}-report.pdf"`);
  return res.status(200).send(pdfBuffer);
});

export { exportPlacementReport };

