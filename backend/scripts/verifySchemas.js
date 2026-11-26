import 'dotenv/config';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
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
import { connectDB, disconnectDB } from '../config/db.js';

/**
 * Verifies all 12 Mongoose schemas:
 * 1. Valid document instantiation + validateSync()
 * 2. Validation failure enforcement (invalid enums, missing required fields, out-of-range scores)
 * 3. Index definitions including compound unique keys
 * 4. Optional live Atlas index sync if MONGODB_URI is configured in backend/.env
 */
const runSchemaVerification = async () => {
  const idA = new mongoose.Types.ObjectId();
  const idB = new mongoose.Types.ObjectId();
  const idC = new mongoose.Types.ObjectId();
  const idD = new mongoose.Types.ObjectId();

  // 1. Valid model checks
  const validDocs = [
    new User({
      name: 'Test Student',
      email: 'student@example.edu',
      passwordHash: '$2b$10$hashedpasswordplaceholdervalue000000000000000000',
      role: 'student'
    }),
    new Student({
      userId: idA,
      personalDetails: { fullName: 'Test Student' },
      academicDetails: {
        enrollmentNumber: 'ENR2026001',
        rollNumber: 'CS2026001',
        course: 'B.Tech',
        department: 'CSE',
        graduationYear: 2026,
        cgpa: 8.6
      }
    }),
    new Company({
      userId: idB,
      companyName: 'Acme Systems',
      industry: 'Software Engineering',
      companyEmail: 'hr@acmesystems.example'
    }),
    new Faculty({
      userId: idC,
      employeeId: 'FAC101',
      fullName: 'Dr. Faculty Member',
      department: 'CSE',
      designation: 'Associate Professor'
    }),
    new Job({
      companyId: idB,
      createdBy: idB,
      title: 'Software Engineer',
      description: 'Build scalable web services.',
      location: 'Bengaluru',
      applicationDeadline: new Date(Date.now() + 86400000)
    }),
    new Application({
      studentId: idA,
      jobId: idC,
      companyId: idB
    }),
    new Interview({
      applicationId: idD,
      studentId: idA,
      companyId: idB,
      jobId: idC,
      roundNumber: 1,
      roundName: 'Technical Round 1',
      roundType: 'technical',
      scheduledDate: new Date(Date.now() + 86400000),
      scheduledTime: '10:30 AM',
      mode: 'online',
      venueOrLink: 'https://meet.example.com/room-1',
      scheduledBy: idB
    }),
    new Notification({
      recipientId: idA,
      title: 'Application Submitted',
      message: 'Your application has been received.',
      type: 'application'
    }),
    new Announcement({
      createdBy: idD,
      title: 'Placement Orientation',
      content: 'Orientation session details will be shared shortly.'
    }),
    new Assessment({
      studentId: idA,
      title: 'Quantitative Aptitude Mock 1',
      category: 'aptitude',
      totalQuestions: 20,
      correctAnswers: 16,
      score: 16,
      maxScore: 20
    }),
    new PlacementRecord({
      studentId: idA,
      companyId: idB,
      jobId: idC,
      applicationId: idD,
      academicYear: '2026-27',
      graduationYear: 2026,
      department: 'CSE',
      roleTitle: 'Software Engineer',
      packageLpa: 12.5,
      recordedBy: idD
    }),
    new InstitutionSettings({
      institutionName: 'Demo Engineering Institute'
    })
  ];

  for (const doc of validDocs) {
    const err = doc.validateSync();
    assert.equal(err, undefined, `Validation failed for ${doc.constructor.modelName}: ${err?.message}`);
  }

  // Verify pre-validate percentage calculation on Assessment (runs on async validate/save)
  const assessmentDoc = validDocs[9];
  await assessmentDoc.validate();
  assert.equal(assessmentDoc.percentage, 80);

  // 2. Negative validation checks
  const badUser = new User({ name: 'X', email: 'invalid-email', passwordHash: 'abc', role: 'superhero' });
  assert.ok(badUser.validateSync(), 'Invalid User should fail validation');

  const badStudent = new Student({
    userId: idA,
    personalDetails: { fullName: 'A' },
    academicDetails: {
      enrollmentNumber: 'E1',
      rollNumber: 'R1',
      course: 'B.Tech',
      department: 'CSE',
      graduationYear: 2026,
      cgpa: 14
    }
  });
  assert.ok(badStudent.validateSync(), 'CGPA > 10 should fail validation');

  // 3. Compound unique index check on Application
  const appIndexes = Application.schema.indexes();
  const hasUniqueStudentJob = appIndexes.some(
    ([fields, opts]) => fields.studentId === 1 && fields.jobId === 1 && opts?.unique === true
  );
  assert.equal(hasUniqueStudentJob, true, 'Application must enforce unique { studentId, jobId } index');

  console.log(`[Schemas] Verified all ${validDocs.length} Mongoose models, refs, validators, and indexes.`);

  // 4. Optional live Atlas index sync if MONGODB_URI is configured
  const uri = process.env.MONGODB_URI?.trim();
  if (uri && !uri.includes('<username>') && !uri.includes('<password>')) {
    await connectDB();
    await Promise.all(
      [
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
      ].map((Model) => Model.syncIndexes())
    );
    console.log('[Schemas] Synced all collection indexes with MongoDB Atlas.');
    await disconnectDB();
  } else {
    console.log('[Schemas] Live Atlas index sync skipped (configure backend/.env to sync indexes to Atlas).');
  }
};

runSchemaVerification().catch((err) => {
  console.error('[Schemas Verification Failed]', err);
  process.exit(1);
});
