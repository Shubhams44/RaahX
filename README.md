# RaahX — Institutional Placement Management Platform

**RaahX** is a college-independent, full-stack Campus Placement Management Platform built with **React.js (Vite + Tailwind CSS)**, **Node.js + Express.js**, and **MongoDB Atlas (`smart_placement_tracker`)**. Designed with a clean **Light & Accent** SaaS interface, it digitizes the complete recruitment lifecycle across four isolated role-based portals: **Admin / TPO**, **Student**, **Company / Recruiter**, and **Faculty**.

---

## Key Features
- **White-Label College-Independent Config:** Institution name, affiliated university, logo, departments, courses, and multiple-offer placement policies are configured dynamically in MongoDB (`InstitutionSettings`)—zero hardcoded institution identity.
- **Four Role-Based Dashboards:**
  - **Admin / TPO:** Real-time MongoDB analytics, student verification & CSV export, company approval & history, job approval, application monitoring, interview scheduling, targeted announcements, institution branding setup, and PDF/CSV reports.
  - **Student:** Multi-section academic/professional profile with deterministic Profile Completion %, PDF resume upload/preview/download, real PDF skill extraction (`unpdf`), automated job eligibility & ineligibility feedback, visual 6-step application timeline, interview calendar, MCQ aptitude/technical assessments, and weighted Placement Readiness Score.
  - **Company / Recruiter:** Company profile & logo upload, job/internship postings with academic eligibility criteria, strictly isolated applicant screening, stage transitions, interview scheduling, and offer recording.
  - **Faculty Mentor:** Assigned cohort monitoring, mock interview & aptitude evaluation logging, structured feedback, student recommendations, and department batch analytics (strictly isolated from Admin controls).
- **Security & Validation:** `bcryptjs` password hashing, short-lived JWT access tokens + HTTP-only rotating refresh cookies, Zod request validation, NoSQL operator sanitization, regex escaping, Helmet headers, rate limiting, and RBAC ownership enforcement.

---

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, React Hook Form, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Mongoose ODM, JWT, `bcryptjs`, `zod`, `multer` 2.x, `nodemailer`, `pdfkit`, `unpdf`, `helmet`, `express-rate-limit`
- **Database:** MongoDB Atlas (`smart_placement_tracker`)

---

## Quick Start (Local Development)

### 1. Configure Backend Environment
```powershell
cd backend
npm install
Copy-Item .env.example .env
```
Edit `backend/.env` and set your real `MONGODB_URI`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`.

### 2. Verify Database, Sync Indexes & Bootstrap Admin
```powershell
npm run verify:db
npm run verify:schemas
npm run setup:admin
```

### 3. Run Backend & Frontend
Terminal 1 (Backend on `http://localhost:5000`):
```powershell
cd backend
npm run dev
```

Terminal 2 (Frontend on `http://localhost:5173`):
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

---

## Testing & Documentation
- **Run Automated Backend Tests:** `cd backend && npm test`
- **Run Live Atlas Persistence E2E Check:** `cd backend && npm run verify:e2e`
- **Architecture Specification:** [ARCHITECTURE.md](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/docs/ARCHITECTURE.md)
- **API Reference:** [API.md](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/docs/API.md)
- **Testing Guide & Postman Collection:** [TESTING.md](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/docs/TESTING.md) · [RaahX.postman_collection.json](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/docs/RaahX.postman_collection.json)
- **Deployment Guide (Vercel + Render + Atlas):** [DEPLOYMENT.md](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/docs/DEPLOYMENT.md)

