import 'dotenv/config';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import createApp from '../app.js';
import {
  User,
  Student,
  Company,
  Job,
  Application,
  Interview,
  PlacementRecord,
  Notification
} from '../models/index.js';

/**
 * End-to-End Live MongoDB Atlas Persistence Verification:
 * Requires valid MONGODB_URI, JWT_SECRET, and JWT_REFRESH_SECRET in backend/.env.
 * Creates an isolated test cohort, exercises the full placement lifecycle over HTTP,
 * disconnects & reconnects to MongoDB Atlas to prove persistence across restart,
 * and removes all temporary test records before exiting.
 */
const runPersistenceE2E = async () => {
  if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('<username>')) {
    console.log('[E2E] Skipped live Atlas persistence test (configure backend/.env first).');
    return;
  }

  const suffix = Date.now();
  const cleanupIds = { userIds: [], studentId: null, companyId: null, jobId: null, appId: null };

  await connectDB();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    // 1. Create temporary Admin user
    const adminPassword = `AdminPass_${suffix}!`;
    const adminUser = await User.create({
      name: 'E2E Test Admin',
      email: `e2e.admin.${suffix}@raahx.test`,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: 'admin',
      isActive: true,
      isVerified: true
    });
    cleanupIds.userIds.push(adminUser._id);

    const adminLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminUser.email, password: adminPassword })
    });
    const adminLogin = await adminLoginRes.json();
    assert.equal(adminLoginRes.status, 200);
    const adminToken = adminLogin.data.accessToken;

    // 2. Register Student via API
    const studentEmail = `e2e.student.${suffix}@raahx.test`;
    const studentRegRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'student',
        name: 'E2E Student',
        email: studentEmail,
        password: 'StudentPass123',
        enrollmentNumber: `E2E_ENR_${suffix}`,
        rollNumber: `E2E_CS_${suffix}`,
        course: 'B.Tech',
        department: 'CSE',
        graduationYear: 2026,
        cgpa: 8.8
      })
    });
    const studentReg = await studentRegRes.json();
    assert.equal(studentRegRes.status, 201);
    const studentToken = studentReg.data.accessToken;
    cleanupIds.userIds.push(studentReg.data.user.id);
    cleanupIds.studentId = studentReg.data.profile._id;

    // 3. Register Company via API
    const companyRegRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'company',
        name: 'E2E Recruiter',
        email: `e2e.hr.${suffix}@raahx.test`,
        password: 'CompanyPass123',
        companyName: `E2E Systems ${suffix}`,
        companyEmail: `careers.${suffix}@e2esystems.test`,
        industry: 'Software'
      })
    });
    const companyReg = await companyRegRes.json();
    assert.equal(companyRegRes.status, 201);
    const companyToken = companyReg.data.accessToken;
    cleanupIds.userIds.push(companyReg.data.user.id);
    cleanupIds.companyId = companyReg.data.profile._id;

    // 4. Admin verifies student & approves company
    const verifyRes = await fetch(`${baseUrl}/students/${cleanupIds.studentId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isVerifiedByAdmin: true })
    });
    assert.equal(verifyRes.status, 200);

    const approveCoRes = await fetch(`${baseUrl}/companies/${cleanupIds.companyId}/approval`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvalStatus: 'approved' })
    });
    assert.equal(approveCoRes.status, 200);

    // 5. Company creates job & Admin approves it
    const jobRes = await fetch(`${baseUrl}/jobs`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${companyToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'E2E Software Engineer',
        jobType: 'full_time',
        description: 'Build distributed REST APIs and React dashboards.',
        requiredSkills: ['React', 'Node.js'],
        packageLpa: { min: 10, max: 14 },
        location: 'Bengaluru',
        eligibility: { minCgpa: 7.5, maxActiveBacklogs: 0, eligibleDepartments: ['CSE'] },
        applicationDeadline: new Date(Date.now() + 7 * 86400000).toISOString()
      })
    });
    const jobJson = await jobRes.json();
    assert.equal(jobRes.status, 201);
    cleanupIds.jobId = jobJson.data._id;

    const approveJobRes = await fetch(`${baseUrl}/jobs/${cleanupIds.jobId}/approval`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvalStatus: 'approved' })
    });
    assert.equal(approveJobRes.status, 200);

    // 6. Student applies & duplicate application is rejected (409)
    const applyRes = await fetch(`${baseUrl}/applications`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: cleanupIds.jobId })
    });
    const applyJson = await applyRes.json();
    assert.equal(applyRes.status, 201);
    cleanupIds.appId = applyJson.data._id;

    const dupApplyRes = await fetch(`${baseUrl}/applications`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: cleanupIds.jobId })
    });
    assert.equal(dupApplyRes.status, 409);

    // 7. Company schedules interview and selects candidate
    const intRes = await fetch(`${baseUrl}/interviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${companyToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicationId: cleanupIds.appId,
        roundNumber: 1,
        roundName: 'Final Technical Round',
        roundType: 'technical',
        scheduledDate: new Date(Date.now() + 86400000).toISOString(),
        scheduledTime: '10:00 AM',
        mode: 'online',
        venueOrLink: 'https://meet.example.com/e2e'
      })
    });
    assert.equal(intRes.status, 201);

    const selectRes = await fetch(`${baseUrl}/applications/${cleanupIds.appId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${companyToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'selected', offeredPackageLpa: 13.5 })
    });
    assert.equal(selectRes.status, 200);

    // 8. Disconnect & reconnect to simulate backend restart persistence
    await disconnectDB();
    await connectDB();

    const persistedPlacement = await PlacementRecord.findOne({ applicationId: cleanupIds.appId });
    assert.ok(persistedPlacement, 'PlacementRecord must persist after DB restart');
    assert.equal(persistedPlacement.packageLpa, 13.5);

    console.log('[E2E Persistence] Full multi-role placement lifecycle and restart persistence PASSED.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await Promise.all([
      Interview.deleteMany({ applicationId: cleanupIds.appId }),
      PlacementRecord.deleteMany({ applicationId: cleanupIds.appId }),
      Application.deleteMany({ _id: cleanupIds.appId }),
      Job.deleteMany({ _id: cleanupIds.jobId }),
      Notification.deleteMany({ recipientId: { $in: cleanupIds.userIds } }),
      Student.deleteMany({ _id: cleanupIds.studentId }),
      Company.deleteMany({ _id: cleanupIds.companyId }),
      User.deleteMany({ _id: { $in: cleanupIds.userIds } })
    ]).catch(() => {});
    await disconnectDB();
  }
};

runPersistenceE2E().catch((err) => {
  console.error('[E2E Persistence Failed]', err);
  process.exit(1);
});

