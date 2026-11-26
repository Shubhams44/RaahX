# RaahX — System Architecture & Technical Specification (Phase 1)

> **Database:** MongoDB Atlas (`smart_placement_tracker`)  
> **Stack:** React.js (Vite + Tailwind CSS) · Node.js · Express.js · MongoDB Atlas (Mongoose)  
> **Theme:** Light & Accent SaaS Design System  
> **Tenancy / Identity Model:** College-independent, configurable institution branding & placement policies

---

## 1. Project Requirement Analysis

### 1.1 Problem Statement
Institutional Training & Placement (T&P) workflows often rely on fragmented spreadsheets, email threads, and static forms—causing missed deadlines, eligibility errors, duplicate applications, opaque recruitment status, and manual reporting overhead. **RaahX** digitizes and automates the end-to-end campus placement lifecycle for any college or university without hardcoding institution-specific names, logos, or rules.

### 1.2 Stakeholder Roles
1. **Admin / Training & Placement Officer (TPO):** Configures institution identity and placement policies, verifies students and companies, approves job postings, manages drives/interviews, broadcasts announcements, and generates analytics & exportable reports.
2. **Student:** Maintains academic/professional profile and PDF resume, discovers eligible jobs, applies with automated eligibility checks, tracks application timeline, attends interviews, takes aptitude assessments, and monitors placement readiness.
3. **Company / Recruiter:** Registers and manages company profile, posts jobs/internships with eligibility criteria, reviews only its own applicants, shortlists/rejects candidates, schedules interviews, and records offers/selections.
4. **Faculty Member:** Tracks assigned/department students' academic & aptitude performance, updates mock interview scores and feedback, recommends students for opportunities, and monitors department readiness—strictly isolated from Admin-only controls.

### 1.3 Core Functional Requirements
- **Configurable Institution Identity:** Institution name, short code, affiliated university, logo URL, departments, and placement policy rules (e.g., max active offers, dream-package thresholds) stored in MongoDB and editable by Admin/TPO.
- **Persistent Database Integrity:** 100% of records, authentication state, and dashboard aggregations live in MongoDB Atlas (`smart_placement_tracker`). Zero mock arrays, zero LocalStorage DB substitutes, zero hardcoded KPI counts.
- **Automated Eligibility Engine:** Server-side verification of CGPA, active/history backlogs, department/course, graduation year, duplicate application prevention, and multiple-offer policy enforcement.
- **Complete Recruitment Lifecycle:** `Applied -> Under Review -> Shortlisted -> Assessment -> Interview Scheduled -> Selected / Rejected / Withdrawn` with timestamped audit history.
- **Advanced Capabilities:** Skill extraction from uploaded PDF resumes against job requirements, smart job recommendations, MCQ aptitude assessments, interview calendar, email + in-app notifications, PDF/CSV report exports, multiple-offer policy tracking, and a transparent Placement Readiness Score (explicitly framed as a readiness metric, not a placement guarantee).

### 1.4 Non-Functional & Security Requirements
- **Security:** `bcryptjs` password hashing, short-lived JWT access tokens + HTTP-only secure refresh cookies, RBAC middleware, resource ownership checks (e.g., Company A cannot access Company B's jobs/applicants), Helmet headers, CORS allowlist, rate limiting, input validation (`zod` / `express-validator`), and strict PDF MIME/size validation via `multer`.
- **Performance:** Indexed MongoDB queries, server-side pagination, and MongoDB aggregation pipelines for real-time analytics.
- **Maintainability:** Modular MVC backend (`routes -> validators -> middleware -> controllers -> services -> models`) and feature-organized React frontend.

---

## 2. Complete System Architecture

```mermaid
flowchart LR
    User["Users: Admin / Student / Company / Faculty"] -->|"HTTPS / Browser"| FE["React + Vite SPA (Tailwind Light & Accent UI)"]
    FE -->|"Axios + JWT + HTTP-Only Cookie"| API["Express.js REST API Gateway"]

    subgraph Backend["Node.js + Express Backend (MVC)"]
        MW["Security & Cross-Cutting Middleware\n(Helmet, CORS, Rate Limit, Auth, RBAC, Multer, Error Handler)"]
        VAL["Request Validators (Zod)"]
        CTRL["Domain Controllers"]
        SVC["Business Services\n(Eligibility, Resume Parser, Email/Nodemailer, Notifications, Readiness, Reports)"]
        MOD["Mongoose ODM Models"]
        API --> MW --> VAL --> CTRL --> SVC --> MOD
    end

    MOD -->|"Mongoose TLS Connection"| DB[("MongoDB Atlas\nsmart_placement_tracker")]
    SVC -->|"SMTP"| MAIL["Email Delivery (Nodemailer)"]
    MW -->|"Validated PDF/Image Storage"| FILES["Local / Object Upload Storage"]
```

---

## 3. Technology Stack Justification

| Layer | Technology | Engineering Rationale |
| :--- | :--- | :--- |
| **Frontend Core** | React.js + Vite (JavaScript) | Component reusability across four dashboards with sub-second HMR and optimized production bundles. |
| **Styling & UI** | Tailwind CSS + Lucide React | Utility-first consistency for our **Light & Accent** theme (`#F8FAFC` canvas, `#FFFFFF` cards, `#2563EB` primary accent, `#0F172A` slate ink). |
| **Routing & Forms** | React Router DOM + React Hook Form | Declarative role-guarded routes and performant schema-aligned form validation with clean error states. |
| **HTTP & Charts** | Axios + Recharts | Centralized Axios interceptors for token refresh/error handling; responsive React-native SVG charts for placement analytics. |
| **Backend Runtime** | Node.js + Express.js | Non-blocking I/O ideal for concurrent recruitment portals, REST APIs, and middleware pipelines. |
| **Auth & Security** | JWT + HTTP-Only Cookies + `bcryptjs` + `helmet` + `express-rate-limit` | Stateless API verification paired with XSS-resistant refresh token handling and brute-force protection. |
| **Validation & Uploads** | `zod` + `multer` | Strict schema validation at API boundaries and safe MIME/size-checked PDF resume & logo handling. |
| **Database** | MongoDB Atlas + Mongoose ODM | Flexible document modeling for nested academic/project histories alongside strong schema validation, ObjectId refs, and aggregation pipelines. |
| **Notifications & Exports** | `nodemailer` + PDF/CSV generators | Automated interview/application emails and downloadable placement reports. |

---

## 4. Complete Folder Structure

```text
raahx/
├── docs/
│   └── ARCHITECTURE.md
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── companyController.js
│   │   ├── facultyController.js
│   │   ├── jobController.js
│   │   ├── applicationController.js
│   │   ├── interviewController.js
│   │   ├── analyticsController.js
│   │   ├── notificationController.js
│   │   ├── announcementController.js
│   │   ├── assessmentController.js
│   │   └── institutionController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── roleMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Student.js
│   │   ├── Company.js
│   │   ├── Faculty.js
│   │   ├── Job.js
│   │   ├── Application.js
│   │   ├── Interview.js
│   │   ├── Notification.js
│   │   ├── Announcement.js
│   │   ├── Assessment.js
│   │   ├── PlacementRecord.js
│   │   └── InstitutionSettings.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── studentRoutes.js
│   │   ├── companyRoutes.js
│   │   ├── facultyRoutes.js
│   │   ├── jobRoutes.js
│   │   ├── applicationRoutes.js
│   │   ├── interviewRoutes.js
│   │   ├── analyticsRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── announcementRoutes.js
│   │   ├── assessmentRoutes.js
│   │   └── institutionRoutes.js
│   ├── services/
│   │   ├── emailService.js
│   │   ├── eligibilityService.js
│   │   ├── notificationService.js
│   │   ├── resumeAnalyzerService.js
│   │   ├── readinessService.js
│   │   └── reportService.js
│   ├── validators/
│   │   ├── authValidator.js
│   │   ├── studentValidator.js
│   │   ├── companyValidator.js
│   │   ├── jobValidator.js
│   │   └── applicationValidator.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── asyncHandler.js
│   │   ├── tokenUtils.js
│   │   └── pagination.js
│   ├── uploads/
│   │   ├── resumes/
│   │   └── logos/
│   ├── scripts/
│   │   └── setupAdmin.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── assets/
        ├── components/
        │   ├── Navbar.jsx
        │   ├── Sidebar.jsx
        │   ├── Footer.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── StatCard.jsx
        │   ├── DataTable.jsx
        │   ├── LoadingSpinner.jsx
        │   ├── NotificationDropdown.jsx
        │   ├── StatusBadge.jsx
        │   └── ConfirmDialog.jsx
        ├── context/
        │   ├── AuthContext.jsx
        │   └── InstitutionContext.jsx
        ├── hooks/
        │   └── useDebounce.js
        ├── layouts/
        │   └── DashboardLayout.jsx
        ├── pages/
        │   ├── auth/
        │   │   ├── Login.jsx
        │   │   ├── Register.jsx
        │   │   └── ForgotPassword.jsx
        │   ├── admin/
        │   │   ├── AdminDashboard.jsx
        │   │   ├── Students.jsx
        │   │   ├── Companies.jsx
        │   │   ├── Jobs.jsx
        │   │   ├── Applications.jsx
        │   │   ├── Interviews.jsx
        │   │   ├── Announcements.jsx
        │   │   ├── Reports.jsx
        │   │   └── InstitutionSetup.jsx
        │   ├── student/
        │   │   ├── StudentDashboard.jsx
        │   │   ├── StudentProfile.jsx
        │   │   ├── BrowseJobs.jsx
        │   │   ├── MyApplications.jsx
        │   │   ├── ApplicationDetails.jsx
        │   │   ├── MyInterviews.jsx
        │   │   ├── ResumeManagement.jsx
        │   │   └── AptitudePrep.jsx
        │   ├── company/
        │   │   ├── CompanyDashboard.jsx
        │   │   ├── CompanyProfile.jsx
        │   │   ├── ManageJobs.jsx
        │   │   ├── Applicants.jsx
        │   │   └── RecruiterInterviews.jsx
        │   └── faculty/
        │       ├── FacultyDashboard.jsx
        │       ├── AssignedStudents.jsx
        │       └── StudentPerformance.jsx
        ├── services/
        │   ├── api.js
        │   └── authService.js
        ├── utils/
        │   └── formatters.js
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

---

## 5. Database Collection Design (`smart_placement_tracker`)

1. **`users`**: `email` (unique), `passwordHash`, `role` (`admin` | `student` | `company` | `faculty`), `name`, `isActive`, `isVerified`, `resetPasswordToken`, `resetPasswordExpires`, `lastLoginAt`, `timestamps`.
2. **`students`**: `userId` (unique ref `User`), `personalDetails` (`phone`, `dob`, `address`, `profilePicture`), `academicDetails` (`institutionName`, `affiliatedUniversity`, `enrollmentNumber` unique, `rollNumber` unique, `course`, `department`, `currentSemester`, `graduationYear`, `tenthPercentage`, `twelvePercentage`, `diplomaPercentage`, `cgpa`, `activeBacklogs`, `historyOfBacklogs`), `professionalDetails` (`technicalSkills[]`, `programmingLanguages[]`, `projects[]`, `internships[]`, `certifications[]`, `achievements[]`, `linkedin`, `github`, `portfolio`), `resume` (`fileName`, `fileUrl`, `extractedSkills[]`, `uploadedAt`), `assignedFacultyId` (ref `Faculty`), `isVerifiedByAdmin`, `placementStatus` (`unplaced` | `placed` | `opted_out`), `mockInterviewScore`, `aptitudeAverageScore`, `profileCompletion`, `timestamps`.
3. **`companies`**: `userId` (unique ref `User`), `companyName`, `logoUrl`, `industry`, `website`, `description`, `headquarters`, `hrContact` (`name`, `phone`, `designation`), `companyEmail` (unique), `approvalStatus` (`pending` | `approved` | `rejected`), `verifiedBy` (ref `User`), `timestamps`.
4. **`faculty`**: `userId` (unique ref `User`), `employeeId` (unique), `department`, `designation`, `phone`, `assignedBatches[]`, `specialization`, `timestamps`.
5. **`jobs`**: `companyId` (ref `Company`), `createdBy` (ref `User`), `title`, `jobType` (`full_time` | `internship` | `ppo`), `description`, `requiredSkills[]`, `packageLpa` (`min`, `max`), `stipendMonthly`, `location`, `workMode` (`onsite` | `hybrid` | `remote`), `eligibility` (`minCgpa`, `maxActiveBacklogs`, `allowHistoryBacklogs`, `eligibleDepartments[]`, `eligibleCourses[]`, `graduationYears[]`), `applicationDeadline`, `approvalStatus` (`pending` | `approved` | `rejected`), `status` (`draft` | `active` | `closed`), `openingsCount`, `timestamps`.
6. **`applications`**: `studentId` (ref `Student`), `jobId` (ref `Job`), `companyId` (ref `Company`), `status` (`applied` | `under_review` | `shortlisted` | `assessment` | `interview_scheduled` | `selected` | `rejected` | `withdrawn`), `statusHistory[]` (`status`, `changedBy`, `note`, `changedAt`), `resumeSnapshotUrl`, `eligibilitySnapshot`, `skillMatchScore`, `offeredPackageLpa`, `offerDetails`, `timestamps`. Compound unique index on `{ studentId: 1, jobId: 1 }`.
7. **`interviews`**: `applicationId` (ref `Application`), `studentId` (ref `Student`), `companyId` (ref `Company`), `jobId` (ref `Job`), `roundNumber`, `roundName`, `roundType` (`aptitude` | `technical` | `hr` | `gd` | `managerial`), `scheduledDate`, `scheduledTime`, `mode` (`online` | `offline`), `venueOrLink`, `result` (`pending` | `cleared` | `failed` | `rescheduled` | `absent`), `feedback`, `scheduledBy` (ref `User`), `timestamps`.
8. **`notifications`**: `recipientId` (ref `User`), `title`, `message`, `type` (`application` | `interview` | `announcement` | `system` | `verification`), `relatedEntity` (`model`, `id`), `isRead`, `readAt`, `timestamps`.
9. **`announcements`**: `createdBy` (ref `User`), `title`, `content`, `targetRoles[]`, `targetDepartments[]`, `priority` (`normal` | `high` | `urgent`), `expiresAt`, `isActive`, `timestamps`.
10. **`assessments`**: `studentId` (ref `Student`), `title`, `category` (`aptitude` | `technical` | `coding` | `mock_interview`), `questions[]` / `totalQuestions`, `score`, `maxScore`, `percentage`, `evaluatedBy` (ref `Faculty` optional), `feedback`, `completedAt`, `timestamps`.
11. **`placementrecords`**: `studentId` (ref `Student`), `companyId` (ref `Company`), `jobId` (ref `Job`), `applicationId` (unique ref `Application`), `academicYear`, `department`, `packageLpa`, `roleTitle`, `offerType` (`full_time` | `internship_ppo`), `offerStatus` (`offered` | `accepted` | `declined`), `recordedAt`, `timestamps`.
12. **`institutionsettings`** *(White-Label Config)*: `institutionName`, `shortName`, `affiliatedUniversity`, `logoUrl`, `contactEmail`, `website`, `departments[]`, `courses[]`, `placementPolicy` (`maxOffersPerStudent`, `dreamPackageThresholdLpa`, `allowMultipleOffers`), `updatedBy` (ref `User`), `timestamps`.

---

## 6. Database Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| STUDENTS : "userId"
    USERS ||--o| COMPANIES : "userId"
    USERS ||--o| FACULTY : "userId"
    USERS ||--o{ NOTIFICATIONS : "recipientId"
    USERS ||--o{ ANNOUNCEMENTS : "createdBy"

    FACULTY ||--o{ STUDENTS : "assignedFacultyId"
    COMPANIES ||--o{ JOBS : "companyId"
    STUDENTS ||--o{ APPLICATIONS : "studentId"
    JOBS ||--o{ APPLICATIONS : "jobId"
    COMPANIES ||--o{ APPLICATIONS : "companyId"

    APPLICATIONS ||--o{ INTERVIEWS : "applicationId"
    STUDENTS ||--o{ ASSESSMENTS : "studentId"
    STUDENTS ||--o{ PLACEMENTRECORDS : "studentId"
    COMPANIES ||--o{ PLACEMENTRECORDS : "companyId"
    APPLICATIONS ||--o| PLACEMENTRECORDS : "applicationId"
```

---

## 7. API Architecture

Base prefix: `/api` · JSON envelope: `{ success, message, data, meta }`

- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `POST /logout`, `POST /refresh`, `POST /forgot-password`, `POST /reset-password`, `GET /me`
- **Institution (`/api/institution`):** `GET /`, `PUT /` (Admin only — white-label name, logo, departments, placement policy)
- **Students (`/api/students`):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /upload-resume`, `PATCH /:id/verify`
- **Companies (`/api/companies`):** `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/approval`
- **Faculty (`/api/faculty`):** `GET /`, `POST /`, `GET /assigned-students`, `PATCH /students/:id/evaluation`, `POST /students/:id/recommend`
- **Jobs (`/api/jobs`):** `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /recommended`
- **Applications (`/api/applications`):** `POST /`, `GET /`, `GET /my`, `GET /:id`, `PATCH /:id/status`, `PATCH /:id/withdraw`
- **Interviews (`/api/interviews`):** `POST /`, `GET /`, `GET /my`, `PUT /:id`, `DELETE /:id`
- **Analytics (`/api/analytics`):** `GET /admin`, `GET /student`, `GET /company`, `GET /faculty`, `GET /export`
- **Notifications & Announcements:** `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `GET /api/announcements`, `POST /api/announcements`, `PUT /api/announcements/:id`, `DELETE /api/announcements/:id`
- **Assessments (`/api/assessments`):** `GET /`, `POST /attempt`, `GET /my`

---

## 8. Light & Accent UI/UX & Dashboard Navigation

### Color Tokens
- **Canvas Background:** `#F8FAFC`
- **Elevated Cards / Panels:** `#FFFFFF` (1px `#E2E8F0` border)
- **Primary Accent:** `#2563EB` (Active nav pill, primary CTA, chart focal series)
- **Secondary Dark Slate:** `#0F172A` (Headings, high-contrast labels)
- **Semantic Status:** Success `#16A34A` · Warning `#F59E0B` · Danger `#DC2626`

### Role Navigation
1. **Admin / TPO:** Overview, Students, Companies, Jobs, Applications, Interviews, Announcements, Reports & Exports, Institution Setup.
2. **Student:** Overview, My Profile, Browse Jobs, My Applications, My Interviews, Resume & Analyzer, Aptitude & Readiness.
3. **Company / Recruiter:** Overview, Company Profile, Manage Jobs, Applicants, Interviews & Selections.
4. **Faculty:** Overview, Assigned Students, Performance & Mock Scores.

---

## 9. 17-Phase Development Roadmap

1. **Phase 1:** Requirement analysis, system architecture, DB design, folder structure, roadmap *(Current)*
2. **Phase 2:** MongoDB Atlas setup & `backend/config/db.js` connection verification
3. **Phase 3:** All Mongoose schemas, validation rules, relationships & indexes
4. **Phase 4:** Core Express server, middleware, error handling & REST API foundations
5. **Phase 5:** Authentication, RBAC, HTTP-only refresh cookies, password reset & secure Admin setup
6. **Phase 6:** React + Vite + Tailwind Light & Accent design system, layouts, reusable UI primitives
7. **Phase 7:** Admin / TPO Dashboard (institution config, student/company verification, management)
8. **Phase 8:** Student Dashboard (profile completion, PDF resume upload/preview, readiness view)
9. **Phase 9:** Company / Recruiter Dashboard (company profile, job creation, isolated applicant management)
10. **Phase 10:** Faculty Dashboard (assigned students, mock scores, aptitude tracking, feedback)
11. **Phase 11:** Eligibility Engine, Job Applications, Duplicate/Offer-Policy Guards & Status Timeline
12. **Phase 12:** Interview Scheduling, Calendar Views, In-App Notifications & Nodemailer Emails
13. **Phase 13:** Dynamic MongoDB Aggregation Analytics (Recharts) & PDF/CSV Reports
14. **Phase 14:** Advanced Features (Resume Skill Analyzer, Smart Job Recommendations, MCQ Aptitude Tests, Readiness Score)
15. **Phase 15:** End-to-End Integration Testing across all 4 roles & persistence after restart
16. **Phase 16:** Security Audit, Rate-Limit/Ownership Verification & Query Optimization
17. **Phase 17:** Production Deployment (Vercel + Render + Atlas) & Final Documentation

