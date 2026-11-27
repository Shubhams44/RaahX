# RaahX — Institutional Placement Management Platform

**RaahX** is a full-stack Campus Placement Management Platform built for **ABESEC Ghaziabad** using **React.js (Vite + Tailwind CSS)**, **Node.js + Express.js**, and **MongoDB Atlas (`smart_placement_tracker`)**. Designed with a clean **Light & Accent** SaaS interface, it digitizes the end-to-end campus recruitment lifecycle across four isolated role-based portals: **Admin / TPO**, **Student**, **Faculty**, and **Company / Recruiter**.

---

## Live Deployment (Render)

- **Frontend Live URL:** https://raahx-frontend.onrender.com
- **Backend API URL:** https://raahx-backend.onrender.com
- **Backend Health Check:** https://raahx-backend.onrender.com/api/health

> **Note:** The backend runs on Render's free tier; if it has been idle, the first request may take ~30–50 seconds to wake up.

---

## Demo Login Credentials (For Faculty Evaluation)

> **Important:** The accounts below are **dedicated demo accounts** populated with sample evaluation data. They are separate from personal/production administrator accounts.

| Role | Email / Username | Password | Portal Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin / TPO** | `demo.tpo@raahx.edu` | `RaahX#Tpo26!Eval` | Analytics, student verification, faculty & company management, job approvals, interviews, announcements, reports (CSV/PDF), institution setup |
| **Student** | `demo.student@raahx.edu` | `RaahX#Stu26!Eval` | Profile & completion %, PDF resume upload/skill extraction, eligible job browsing & applications, interview schedule, aptitude & readiness score |
| **Faculty** | `demo.faculty@raahx.edu` | `RaahX#Fac26!Eval` | Assigned cohort tracking, mock interview & aptitude evaluation logging, student recommendations, department batch analytics |
| **Company / Recruiter** | `demo.company@raahx.edu` | `RaahX#Rec26!Eval` | Company profile, job/internship posting, applicant screening & stage transitions, interview scheduling, offer recording |

### Instructions for Accessing the Live Application
1. Open the live frontend at **https://raahx-frontend.onrender.com**.
2. On the **Sign In** page, enter the email and password for any of the four demo roles listed above.
3. Explore each role's dedicated dashboard, sidebar modules, and live MongoDB-backed workflows.
4. Sign out from the top-right **Logout** button to switch roles and evaluate another portal.

---

## Key Features & User Roles

- **Admin / TPO:** Real-time MongoDB placement analytics, student verification & CSV export, company approval workflow, job approval, application & interview monitoring, targeted announcements, institution white-label settings, and downloadable PDF/CSV reports.
- **Student:** Academic/professional profile with deterministic Profile Completion %, PDF resume upload/preview/download with PDF skill extraction (`unpdf`), automated job eligibility checks, application status timeline, interview calendar, aptitude prep, and Placement Readiness Score.
- **Faculty Mentor:** Assigned student cohort monitoring, mock interview & aptitude score evaluation, structured feedback, placement recommendations, and department batch analytics (strictly isolated from Admin controls).
- **Company / Recruiter:** Company profile & logo management, job/internship postings with academic eligibility criteria, isolated applicant screening, interview scheduling, and offer recording.
- **Security & Architecture:** `bcryptjs` password hashing, JWT access tokens + HTTP-only refresh cookies, Zod request validation, NoSQL operator sanitization, Helmet security headers, rate limiting, CORS origin enforcement, and RBAC route protection.

---

## Technologies Used

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, React Hook Form, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Mongoose ODM, JWT, `bcryptjs`, `zod`, `multer`, `nodemailer`, `pdfkit`, `unpdf`, `helmet`, `express-rate-limit`
- **Database:** MongoDB Atlas (`smart_placement_tracker`)
- **Hosting:** Render (Static Site for Frontend + Node Web Service for Backend)

---

## Project Architecture

```text
RaahX/
├── backend/                # Node.js + Express REST API, Mongoose models, RBAC & analytics
│   ├── config/             # MongoDB Atlas connection & environment config
│   ├── controllers/        # Auth, Student, Company, Faculty, Job, Application, Interview, Analytics
│   ├── middleware/         # JWT auth, RBAC roles, Zod validation, rate limiting, sanitization
│   ├── models/             # 12 Mongoose schemas
│   ├── routes/             # Modular /api/* endpoints + /api/health
│   └── tests/              # Automated unit & integration tests
├── frontend/               # React + Vite SPA
│   ├── public/             # Static assets & SPA fallback rules
│   └── src/                # Components, layouts, contexts, role-based pages, API client
├── docs/                   # Architecture, API, Testing, Deployment guides & Postman collection
└── render.yaml             # Render deployment blueprint (raahx-backend & raahx-frontend)
```

### Documentation Links
- [Architecture Specification](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Testing Guide & Postman Collection](docs/TESTING.md) · [RaahX.postman_collection.json](docs/RaahX.postman_collection.json)
- [Deployment Guide](docs/DEPLOYMENT.md)

---

## Local Development Quick Start

1. **Backend (`http://localhost:5000`):**
   ```powershell
   cd backend
   npm install
   Copy-Item .env.example .env
   # Set MONGODB_URI, JWT_SECRET, and JWT_REFRESH_SECRET in backend/.env
   npm run verify:db
   npm run dev
   ```
2. **Frontend (`http://localhost:5173`):**
   ```powershell
   cd frontend
   npm install
   Copy-Item .env.example .env
   npm run dev
   ```
3. **Run Backend Tests:**
   ```powershell
   cd backend
   npm test
   ```

---

## Team Details

**Developed & Maintained By:**
- **SHUBHAM SHARMA**
- **SHAGUN**
- **CSE – Section 26**
- **Full Stack Development Team — ABESEC Ghaziabad**
