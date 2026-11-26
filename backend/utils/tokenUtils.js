import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import env, { requireJwtSecrets } from '../config/env.js';

const REFRESH_COOKIE_NAME = 'raahx_refresh_token';

const generateAccessToken = (user) => {
  requireJwtSecrets();
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
};

const generateRefreshToken = (user) => {
  requireJwtSecrets();
  return jwt.sign(
    {
      sub: user._id.toString(),
      tokenType: 'refresh'
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
};

const verifyAccessToken = (token) => {
  requireJwtSecrets();
  return jwt.verify(token, env.jwtSecret);
};

const verifyRefreshToken = (token) => {
  requireJwtSecrets();
  return jwt.verify(token, env.jwtRefreshSecret);
};

const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(rawToken).digest('hex');

const generateResetTokenPair = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashToken(rawToken);
  return { rawToken, hashedToken };
};

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth'
});

export {
  REFRESH_COOKIE_NAME,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  generateResetTokenPair,
  getRefreshCookieOptions
};

