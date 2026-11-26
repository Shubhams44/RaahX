import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const RESUME_DIR = path.join(env.uploadsRoot, 'resumes');
const LOGO_DIR = path.join(env.uploadsRoot, 'logos');

fs.mkdirSync(RESUME_DIR, { recursive: true });
fs.mkdirSync(LOGO_DIR, { recursive: true });

const createDiskStorage = (destinationDir) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, destinationDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
    }
  });

const pdfFileFilter = (_req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';
  if (!isPdfMime || !isPdfExt) {
    return cb(new ApiError(400, 'Only valid PDF files (.pdf) are allowed for resumes.'));
  }
  return cb(null, true);
};

const imageFileFilter = (_req, file, cb) => {
  const allowedMimes = ['image/png', 'image/jpeg', 'image/webp'];
  const allowedExts = ['.png', '.jpg', '.jpeg', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (!allowedMimes.includes(file.mimetype) || !allowedExts.includes(ext)) {
    return cb(new ApiError(400, 'Only PNG, JPG, or WEBP images are allowed.'));
  }
  return cb(null, true);
};

const uploadResume = multer({
  storage: createDiskStorage(RESUME_DIR),
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB max
  }
});

const uploadLogo = multer({
  storage: createDiskStorage(LOGO_DIR),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2 MB max
  }
});

export { RESUME_DIR, LOGO_DIR, uploadResume, uploadLogo };

