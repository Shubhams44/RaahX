# RaahX Testing & Verification Guide (Phase 15)

## 1. Automated Backend Suite
Run all unit and module integration checks (Mongoose schemas, Auth/RBAC guards, Eligibility engine, Profile Completion, Readiness Score, PDF/CSV Report generation, and PDF Resume Skill Extraction):
```powershell
cd "C:\Users\Shubham Sharma\.gemini\antigravity\scratch\raahx\backend"
npm test
```

## 2. Live MongoDB Atlas End-to-End Persistence Test
Once `backend/.env` contains your real `MONGODB_URI`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`, run:
```powershell
npm run verify:e2e
```
This tests live registration, verification, job creation/approval, application & duplicate rejection (`409`), interview scheduling, offer selection (`PlacementRecord`), database disconnect/reconnect persistence, and cleans up all temporary test records.

## 3. Manual Role-by-Role QA Checklist
1. **Admin / TPO:** Bootstrap with `npm run setup:admin`, sign in, configure Institution Setup (`/admin/institution`), verify Student, approve Company, approve Job, publish Announcement, inspect Recharts on `/admin/reports`, and download PDF/CSV reports.
2. **Student:** Register/sign in, update Profile (`/student/profile`), upload PDF resume (`/student/resume`), run Resume Analyzer, check Eligibility reasons & Apply on `/student/jobs`, track timeline on `/student/applications/:id`, check `/student/interviews`, and attempt MCQ tests on `/student/aptitude`.
3. **Company:** Sign in, upload logo (`/company/profile`), create Job (`/company/jobs`), screen & shortlist only own applicants (`/company/applicants`), schedule interview & mark selected (`/company/interviews`).
4. **Faculty:** Sign in, verify Admin-only routes reject with `403`, view assigned students (`/faculty/students`), update mock/aptitude scores & feedback (`/faculty/performance`).

## 4. Postman Collection
Import [RaahX.postman_collection.json](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/docs/RaahX.postman_collection.json) into Postman, set `accessToken` from `POST /api/auth/login`, and test endpoints individually.

