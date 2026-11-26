import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {
  registerSchema,
  loginSchema,
  resetPasswordSchema
} from '../validators/authValidator.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateResetTokenPair,
  hashToken
} from '../utils/tokenUtils.js';
import env from '../config/env.js';

/**
 * Verifies Phase 5 Auth & RBAC building blocks:
 * - Zod registration validator accepts student/company and rejects admin/faculty self-registration
 * - bcryptjs hashing + compare roundtrip
 * - JWT access + refresh signing/verification & SHA-256 reset token hashing
 * - Role-Based Access Control middleware rejects unauthorized roles with 403
 */
const runAuthVerification = async () => {
  // Temporarily inject non-prod test-only ephemeral runtime secrets if .env isn't populated yet
  if (!env.jwtSecret || env.jwtSecret.includes('replace_with')) {
    env.jwtSecret = 'ephemeral-verification-access-secret-0123456789abcdef';
  }
  if (!env.jwtRefreshSecret || env.jwtRefreshSecret.includes('replace_with')) {
    env.jwtRefreshSecret = 'ephemeral-verification-refresh-secret-0123456789abcdef';
  }

  // 1. Validate student registration payload
  const studentParsed = registerSchema.parse({
    role: 'student',
    name: 'Aarav Patel',
    email: 'aarav@example.edu',
    password: 'Password123',
    enrollmentNumber: 'ENR202601',
    rollNumber: 'CS2601',
    course: 'B.Tech',
    department: 'CSE',
    graduationYear: 2026,
    cgpa: 8.5
  });
  assert.equal(studentParsed.role, 'student');

  // 2. Reject self-registration as admin or faculty
  assert.throws(
    () =>
      registerSchema.parse({
        role: 'admin',
        name: 'Rogue Admin',
        email: 'rogue@example.edu',
        password: 'Password123'
      }),
    'Self-registration as admin must be blocked'
  );
  assert.throws(
    () =>
      registerSchema.parse({
        role: 'faculty',
        name: 'Self Faculty',
        email: 'fac@example.edu',
        password: 'Password123'
      }),
    'Self-registration as faculty must be blocked'
  );

  // 3. Login & reset password validators
  const loginParsed = loginSchema.parse({ email: 'USER@EXAMPLE.EDU', password: 'Password123' });
  assert.equal(loginParsed.email, 'user@example.edu');
  assert.throws(() => resetPasswordSchema.parse({ token: 'short', password: 'weak' }));

  // 4. bcrypt hashing roundtrip
  const hash = await bcrypt.hash('Password123', 10);
  assert.equal(await bcrypt.compare('Password123', hash), true);
  assert.equal(await bcrypt.compare('WrongPass123', hash), false);

  // 5. JWT access & refresh roundtrip + reset token hash
  const fakeUser = {
    _id: new mongoose.Types.ObjectId(),
    role: 'student',
    email: 'aarav@example.edu'
  };
  const accessToken = generateAccessToken(fakeUser);
  const refreshToken = generateRefreshToken(fakeUser);
  const decodedAccess = verifyAccessToken(accessToken);
  const decodedRefresh = verifyRefreshToken(refreshToken);
  assert.equal(decodedAccess.sub, fakeUser._id.toString());
  assert.equal(decodedAccess.role, 'student');
  assert.equal(decodedRefresh.tokenType, 'refresh');

  const { rawToken, hashedToken } = generateResetTokenPair();
  assert.equal(hashToken(rawToken), hashedToken);

  // 6. RBAC authorizeRoles middleware checks
  let adminBlockErr = null;
  authorizeRoles('admin')({ user: { role: 'student' } }, {}, (err) => {
    adminBlockErr = err;
  });
  assert.equal(adminBlockErr?.statusCode, 403);

  let adminPassErr = 'not-called';
  authorizeRoles('admin', 'faculty')({ user: { role: 'faculty' } }, {}, (err) => {
    adminPassErr = err;
  });
  assert.equal(adminPassErr, undefined);

  console.log('[Auth & RBAC] Verified validators, admin/faculty self-register block, bcrypt, JWT access/refresh, reset hashing, and RBAC middleware.');
};

runAuthVerification().catch((err) => {
  console.error('[Auth Verification Failed]', err);
  process.exit(1);
});

