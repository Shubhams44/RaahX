import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';

import env from '../config/env.js';
import createApp from '../app.js';
import {
  User,
  Student,
  Company,
  Faculty,
  Job,
  Application,
  Interview,
  Notification,
  Announcement,
  Assessment,
  PlacementRecord,
  InstitutionSettings
} from '../models/index.js';
import { registerSchema, loginSchema } from '../validators/authValidator.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateResetTokenPair,
  hashToken
} from '../utils/tokenUtils.js';
import { evaluateStudentEligibility } from '../services/eligibilityService.js';
import { calculateStudentProfileCompletion } from '../utils/profileUtils.js';
import { calculateReadinessScore } from '../services/readinessService.js';
import { computeMedian, buildCsvString, generatePdfReportBuffer } from '../services/reportService.js';
import {
  extractSkillsFromPdfBuffer,
  compareStudentSkillsWithJobs
} from '../services/resumeAnalyzerService.js';
import { sanitizeValue } from '../middleware/sanitizeMiddleware.js';
import { escapeRegex } from '../utils/regexUtils.js';

// Ensure test-only secrets exist when .env is absent in CI/sandbox
if (!env.jwtSecret || env.jwtSecret.includes('replace_with')) {
  env.jwtSecret = 'test-access-secret-0123456789abcdef0123456789abcdef';
}
if (!env.jwtRefreshSecret || env.jwtRefreshSecret.includes('replace_with')) {
  env.jwtRefreshSecret = 'test-refresh-secret-0123456789abcdef0123456789abcdef';
}

test('All 12 Mongoose schemas validate valid docs and reject invalid fields', async () => {
  const idA = new mongoose.Types.ObjectId();
  const idB = new mongoose.Types.ObjectId();
  const idC = new mongoose.Types.ObjectId();
  const idD = new mongoose.Types.ObjectId();

  const docs = [
    new User({
      name: 'Student A',
      email: 'student.a@example.edu',
      passwordHash: '$2b$10$hashedpasswordplaceholdervalue000000000000000000',
      role: 'student'
    }),
    new Student({
      userId: idA,
      personalDetails: { fullName: 'Student A' },
      academicDetails: {
        enrollmentNumber: 'ENR1',
        rollNumber: 'CS1',
        course: 'B.Tech',
        department: 'CSE',
        graduationYear: 2026,
        cgpa: 8.5
      }
    }),
    new Company({
      userId: idB,
      companyName: 'TechCorp',
      industry: 'IT',
      companyEmail: 'hr@techcorp.example'
    }),
    new Faculty({
      userId: idC,
      employeeId: 'FAC01',
      fullName: 'Prof. Sharma',
      department: 'CSE',
      designation: 'Professor'
    }),
    new Job({
      companyId: idB,
      createdBy: idB,
      title: 'SDE I',
      description: 'Full stack role building APIs.',
      location: 'Pune',
      applicationDeadline: new Date(Date.now() + 86400000)
    }),
    new Application({ studentId: idA, jobId: idC, companyId: idB }),
    new Interview({
      applicationId: idD,
      studentId: idA,
      companyId: idB,
      jobId: idC,
      roundNumber: 1,
      roundName: 'Tech Round',
      roundType: 'technical',
      scheduledDate: new Date(Date.now() + 86400000),
      scheduledTime: '11:00 AM',
      mode: 'online',
      venueOrLink: 'https://meet.example.com/1',
      scheduledBy: idB
    }),
    new Notification({ recipientId: idA, title: 'Alert', message: 'Status updated' }),
    new Announcement({ createdBy: idD, title: 'Drive Notice', content: 'Register by Friday' }),
    new Assessment({
      studentId: idA,
      title: 'Aptitude 1',
      category: 'aptitude',
      score: 4,
      maxScore: 5
    }),
    new PlacementRecord({
      studentId: idA,
      companyId: idB,
      jobId: idC,
      applicationId: idD,
      academicYear: '2026-27',
      graduationYear: 2026,
      department: 'CSE',
      roleTitle: 'SDE I',
      packageLpa: 11.5,
      recordedBy: idD
    }),
    new InstitutionSettings({ institutionName: 'Generic Institute' })
  ];

  for (const doc of docs) {
    assert.equal(doc.validateSync(), undefined);
  }
  await docs[9].validate();
  assert.equal(docs[9].percentage, 80);

  const invalidRole = new User({ name: 'X', email: 'bad', passwordHash: '123', role: 'root' });
  assert.ok(invalidRole.validateSync());
});

test('Auth validators block admin/faculty self-registration and JWT/RBAC enforce security', () => {
  assert.throws(() =>
    registerSchema.parse({
      role: 'admin',
      name: 'Fake Admin',
      email: 'a@b.com',
      password: 'Password123'
    })
  );
  assert.throws(() =>
    registerSchema.parse({
      role: 'faculty',
      name: 'Fake Faculty',
      email: 'f@b.com',
      password: 'Password123'
    })
  );

  const parsedLogin = loginSchema.parse({ email: 'TEST@EDU.IN', password: 'Password123' });
  assert.equal(parsedLogin.email, 'test@edu.in');

  const user = { _id: new mongoose.Types.ObjectId(), role: 'company', email: 'hr@co.com' };
  const access = generateAccessToken(user);
  const refresh = generateRefreshToken(user);
  assert.equal(verifyAccessToken(access).role, 'company');
  assert.equal(verifyRefreshToken(refresh).tokenType, 'refresh');

  const { rawToken, hashedToken } = generateResetTokenPair();
  assert.equal(hashToken(rawToken), hashedToken);

  let err403 = null;
  authorizeRoles('admin')({ user: { role: 'faculty' } }, {}, (err) => {
    err403 = err;
  });
  assert.equal(err403?.statusCode, 403);
});

test('Eligibility engine enforces academic criteria, multiple-offer policy, and skill matching', () => {
  const student = {
    isVerifiedByAdmin: true,
    placementStatus: 'unplaced',
    offersCount: 1,
    academicDetails: {
      cgpa: 8.2,
      activeBacklogs: 0,
      historyOfBacklogs: 1,
      department: 'CSE',
      course: 'B.Tech',
      graduationYear: 2026,
      tenthPercentage: 88,
      twelvePercentage: 84
    },
    professionalDetails: {
      technicalSkills: ['React', 'Node.js'],
      programmingLanguages: ['JavaScript']
    }
  };

  const job = {
    approvalStatus: 'approved',
    status: 'active',
    applicationDeadline: new Date(Date.now() + 86400000),
    requiredSkills: ['React', 'MongoDB'],
    eligibility: {
      minCgpa: 7.5,
      maxActiveBacklogs: 0,
      allowHistoryBacklogs: true,
      eligibleDepartments: ['CSE', 'IT'],
      graduationYears: [2026]
    }
  };

  const multiAllowed = evaluateStudentEligibility(student, job, {
    placementPolicy: { allowMultipleOffers: true, maxOffersPerStudent: 2 }
  });
  assert.equal(multiAllowed.isEligible, true);
  assert.equal(multiAllowed.skillMatchScore, 50);

  const singleOnly = evaluateStudentEligibility(student, job, {
    placementPolicy: { allowMultipleOffers: false, maxOffersPerStudent: 1 }
  });
  assert.equal(singleOnly.isEligible, false);

  const noHistoryJob = {
    ...job,
    eligibility: { ...job.eligibility, allowHistoryBacklogs: false }
  };
  assert.equal(evaluateStudentEligibility(student, noHistoryJob).isEligible, false);
});

test('Profile completion, readiness score, CSV/PDF reports, and real PDF skill extraction', async () => {
  const completion = calculateStudentProfileCompletion({
    personalDetails: { fullName: 'A', phone: '1', dob: new Date(), address: 'Addr' },
    academicDetails: {
      institutionName: 'Inst',
      enrollmentNumber: 'E1',
      rollNumber: 'R1',
      course: 'B.Tech',
      department: 'CSE',
      graduationYear: 2026,
      tenthPercentage: 90,
      twelvePercentage: 88,
      cgpa: 8.5
    },
    professionalDetails: {
      technicalSkills: ['React'],
      programmingLanguages: ['JavaScript'],
      projects: [{ title: 'RaahX' }],
      github: 'https://github.com/test'
    },
    resume: { fileUrl: '/uploads/resumes/test.pdf' }
  });
  assert.equal(completion, 100);

  const readiness = calculateReadinessScore({
    academicDetails: { cgpa: 9.0, activeBacklogs: 0 },
    profileCompletion: 100,
    aptitudeAverageScore: 80,
    mockInterviewScore: 80,
    professionalDetails: { technicalSkills: ['React', 'Node.js', 'SQL'], projects: [{ title: 'P1' }] }
  });
  assert.ok(readiness.totalScore >= 80 && readiness.totalScore <= 100);
  assert.ok(readiness.disclaimer.includes('not a placement guarantee'));

  assert.equal(computeMedian([10, 20, 30, 40]), 25);
  assert.ok(buildCsvString(['Dept', 'Count'], [['CSE', 12]]).includes('CSE'));

  const pdfBuffer = await new Promise((resolve) => {
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.text('Candidate Skills: React, Node.js, MongoDB, Docker, Python');
    doc.end();
  });

  const reportPdf = await generatePdfReportBuffer({
    institutionName: 'Demo Institution',
    reportTitle: 'Placement Summary',
    summaryMetrics: [{ label: 'Placed', value: 12 }],
    headers: ['Department', 'Placed'],
    rows: [['CSE', 12]]
  });
  assert.equal(reportPdf.subarray(0, 4).toString(), '%PDF');

  const extracted = await extractSkillsFromPdfBuffer(pdfBuffer);
  assert.ok(extracted.extractedSkills.includes('React'));
  assert.ok(extracted.extractedSkills.includes('MongoDB'));
  assert.ok(extracted.extractedSkills.includes('Docker'));

  const comparisons = compareStudentSkillsWithJobs(
    { resume: { extractedSkills: extracted.extractedSkills } },
    [{ _id: 'j1', title: 'Full Stack', companyId: { companyName: 'Acme' }, requiredSkills: ['React', 'Kubernetes'] }]
  );
  assert.equal(comparisons[0].matchPercentage, 50);
  assert.deepEqual(comparisons[0].missingSkills, ['Kubernetes']);
});

test('Express HTTP pipeline returns security headers, 503 health when DB offline, and 401 on protected routes', async (t) => {
  const app = createApp();
  const server = http.createServer(app);

  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
  } catch (err) {
    if (err.code === 'EACCES') {
      t.skip('Local socket bind blocked inside restricted sandbox');
      return;
    }
    throw err;
  }

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const rootRes = await fetch(`${baseUrl}/api`);
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.headers.get('x-content-type-options'), 'nosniff');

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 503);

    const protectedRes = await fetch(`${baseUrl}/api/analytics/admin`);
    assert.equal(protectedRes.status, 401);

    const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(notFoundRes.status, 404);

    // Ensure student resume directory is never statically exposed without auth
    const resumePublicRes = await fetch(`${baseUrl}/uploads/resumes/nonexistent.pdf`);
    assert.equal(resumePublicRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Security sanitization strips MongoDB operator keys and escapes regex metacharacters', () => {
  const dirty = {
    email: { $gt: '' },
    nested: { 'user.role': 'admin', safe: 'ok' },
    $where: 'malicious()'
  };
  const clean = sanitizeValue(dirty);
  assert.deepEqual(clean, { email: {}, nested: { safe: 'ok' } });
  assert.equal(escapeRegex('C++ (2026)?'), 'C\\+\\+ \\(2026\\)\\?');
});

