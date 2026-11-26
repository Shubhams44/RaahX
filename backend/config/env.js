import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: process.env.JWT_SECRET?.trim() || '',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET?.trim() || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  smtpHost: process.env.SMTP_HOST?.trim() || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: process.env.SMTP_USER?.trim() || '',
  smtpPass: process.env.SMTP_PASS?.trim() || '',
  emailFrom: process.env.EMAIL_FROM?.trim() || 'noreply@raahx.local',
  uploadsRoot: path.resolve(__dirname, '..', 'uploads')
};

const requireJwtSecrets = () => {
  if (!env.jwtSecret || env.jwtSecret.includes('replace_with')) {
    throw new Error('JWT_SECRET is missing or still uses placeholder text in backend/.env');
  }
  if (!env.jwtRefreshSecret || env.jwtRefreshSecret.includes('replace_with')) {
    throw new Error('JWT_REFRESH_SECRET is missing or still uses placeholder text in backend/.env');
  }
};

export { requireJwtSecrets };
export default env;

