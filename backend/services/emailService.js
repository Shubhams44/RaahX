import nodemailer from 'nodemailer';
import env from '../config/env.js';

const isSmtpConfigured = () =>
  Boolean(env.smtpHost && env.smtpUser && env.smtpPass);

const createTransporter = () =>
  nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass
    }
  });

/**
 * Sends transactional emails via Nodemailer when SMTP is configured.
 * Fails gracefully without leaking credentials.
 */
const sendEmail = async ({ to, subject, text, html }) => {
  if (!isSmtpConfigured()) {
    console.warn(`[Email] SMTP not configured. Skipped sending "${subject}" to ${to}.`);
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  const transporter = createTransporter();
  const info = await transporter.sendMail({
    from: env.emailFrom,
    to,
    subject,
    text,
    html
  });

  return { sent: true, messageId: info.messageId };
};

const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  return sendEmail({
    to,
    subject: 'RaahX Password Reset Request',
    text: `Hello ${name},\n\nUse the link below within 15 minutes to reset your RaahX password:\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
    html: `<p>Hello ${name},</p><p>Click the link below within <strong>15 minutes</strong> to reset your RaahX password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p>`
  });
};

const sendInterviewScheduledEmail = async ({
  to,
  studentName,
  companyName,
  jobTitle,
  roundName,
  scheduledDate,
  scheduledTime,
  mode,
  venueOrLink
}) => {
  const formattedDate = new Date(scheduledDate).toDateString();
  return sendEmail({
    to,
    subject: `Interview Scheduled: ${companyName} (${roundName})`,
    text: `Hello ${studentName},\n\nYour ${roundName} interview for ${jobTitle} at ${companyName} is scheduled on ${formattedDate} at ${scheduledTime}.\nMode: ${mode}\nVenue/Link: ${venueOrLink}\n\nBest wishes,\nRaahX Placement Cell`,
    html: `<p>Hello ${studentName},</p><p>Your <strong>${roundName}</strong> interview for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> is scheduled:</p><ul><li><strong>Date:</strong> ${formattedDate}</li><li><strong>Time:</strong> ${scheduledTime}</li><li><strong>Mode:</strong> ${mode}</li><li><strong>Venue / Link:</strong> ${venueOrLink}</li></ul>`
  });
};

const sendApplicationStatusEmail = async ({ to, studentName, companyName, jobTitle, status }) => {
  const readable = status.replace(/_/g, ' ').toUpperCase();
  return sendEmail({
    to,
    subject: `Application Update: ${jobTitle} at ${companyName} (${readable})`,
    text: `Hello ${studentName},\n\nYour application for ${jobTitle} at ${companyName} is now: ${readable}.\nLog in to RaahX to view your timeline.\n`,
    html: `<p>Hello ${studentName},</p><p>Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> has moved to <strong>${readable}</strong>.</p>`
  });
};

export {
  isSmtpConfigured,
  sendEmail,
  sendPasswordResetEmail,
  sendInterviewScheduledEmail,
  sendApplicationStatusEmail
};

