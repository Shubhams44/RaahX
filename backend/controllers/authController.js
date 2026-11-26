import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { User, Student, Company, Faculty } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendSuccess from '../utils/apiResponse.js';
import {
  REFRESH_COOKIE_NAME,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateResetTokenPair,
  getRefreshCookieOptions
} from '../utils/tokenUtils.js';
import { sendPasswordResetEmail } from '../services/emailService.js';

const SALT_ROUNDS = 12;

const loadRoleProfile = async (user) => {
  if (user.role === 'student') {
    return Student.findOne({ userId: user._id });
  }
  if (user.role === 'company') {
    return Company.findOne({ userId: user._id });
  }
  if (user.role === 'faculty') {
    return Faculty.findOne({ userId: user._id });
  }
  return null;
};

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  isVerified: user.isVerified,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt
});

const issueSessionTokens = async (user, res) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLoginAt = new Date();
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  return accessToken;
};

/**
 * POST /api/auth/register
 * Supports Student & Company self-registration with clean rollback if profile creation fails.
 */
const register = asyncHandler(async (req, res) => {
  const payload = req.body;

  const existingUser = await User.findOne({ email: payload.email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(payload.password, SALT_ROUNDS);

  const user = await User.create({
    name: payload.name,
    email: payload.email,
    passwordHash,
    role: payload.role,
    isActive: true,
    isVerified: payload.role === 'student'
  });

  let profile = null;
  try {
    if (payload.role === 'student') {
      profile = await Student.create({
        userId: user._id,
        personalDetails: {
          fullName: payload.name,
          phone: payload.phone || ''
        },
        academicDetails: {
          institutionName: payload.institutionName || '',
          affiliatedUniversity: payload.affiliatedUniversity || '',
          enrollmentNumber: payload.enrollmentNumber,
          rollNumber: payload.rollNumber,
          course: payload.course,
          department: payload.department,
          currentSemester: payload.currentSemester || 1,
          graduationYear: payload.graduationYear,
          cgpa: payload.cgpa ?? 0
        }
      });
    } else if (payload.role === 'company') {
      profile = await Company.create({
        userId: user._id,
        companyName: payload.companyName,
        companyEmail: payload.companyEmail,
        industry: payload.industry,
        website: payload.website || '',
        headquarters: payload.headquarters || '',
        description: payload.description || '',
        hrContact: {
          name: payload.hrContactName || payload.name,
          phone: payload.hrContactPhone || '',
          designation: payload.hrContactDesignation || ''
        },
        approvalStatus: 'pending'
      });
    }
  } catch (profileError) {
    await User.findByIdAndDelete(user._id);
    throw profileError;
  }

  const accessToken = await issueSessionTokens(user, res);

  return sendSuccess(res, {
    statusCode: 201,
    message:
      payload.role === 'company'
        ? 'Company registered successfully. Pending TPO/Admin verification.'
        : 'Student account registered successfully.',
    data: {
      accessToken,
      user: sanitizeUser(user),
      profile
    }
  });
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact your institution TPO.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const accessToken = await issueSessionTokens(user, res);
  const profile = await loadRoleProfile(user);

  return sendSuccess(res, {
    message: 'Login successful',
    data: {
      accessToken,
      user: sanitizeUser(user),
      profile
    }
  });
});

/**
 * POST /api/auth/refresh
 */
const refreshAccessToken = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token cookie is missing.');
  }

  const decoded = verifyRefreshToken(rawRefreshToken);
  if (decoded.tokenType !== 'refresh') {
    throw new ApiError(401, 'Invalid refresh token type.');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || !user.isActive || !user.refreshTokenHash) {
    throw new ApiError(401, 'Session is no longer valid. Please log in again.');
  }

  if (hashToken(rawRefreshToken) !== user.refreshTokenHash) {
    // Possible token reuse: revoke active session hash
    user.refreshTokenHash = null;
    await user.save();
    throw new ApiError(401, 'Refresh token mismatch. Please log in again.');
  }

  const accessToken = await issueSessionTokens(user, res);
  return sendSuccess(res, {
    message: 'Access token refreshed',
    data: { accessToken }
  });
});

/**
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (rawRefreshToken) {
    try {
      const decoded = verifyRefreshToken(rawRefreshToken);
      await User.findByIdAndUpdate(decoded.sub, { $set: { refreshTokenHash: null } });
    } catch {
      // Clear cookie regardless of expired/invalid refresh token
    }
  }

  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/auth'
  });

  return sendSuccess(res, { message: 'Logged out successfully' });
});

/**
 * POST /api/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user && user.isActive) {
    const { rawToken, hashedToken } = generateResetTokenPair();
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl
    });
  }

  return sendSuccess(res, {
    message: 'If an account exists for that email, password reset instructions have been sent.'
  });
});

/**
 * POST /api/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashedToken = hashToken(token);

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() }
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  user.refreshTokenHash = null; // Invalidate active sessions
  await user.save();

  return sendSuccess(res, {
    message: 'Password has been reset successfully. Please log in with your new password.'
  });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  const profile = await loadRoleProfile(req.user);
  return sendSuccess(res, {
    message: 'Authenticated user fetched',
    data: {
      user: sanitizeUser(req.user),
      profile
    }
  });
});

export {
  register,
  login,
  refreshAccessToken,
  logout,
  forgotPassword,
  resetPassword,
  getMe
};

