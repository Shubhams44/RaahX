# RaahX REST API Reference

Base URL: `http://localhost:5000/api`  
Response Envelope: `{ "success": boolean, "message": string, "data": any, "meta"?: object, "errors"?: array }`

## 1. System & Institution
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api` | Public | API manifest |
| `GET` | `/api/health` | Public | Live MongoDB Atlas health check |
| `GET` | `/api/institution` | Public | Fetch white-label institution branding & policies |
| `PUT` | `/api/institution` | Admin | Update institution branding, departments, courses & placement policy |
| `POST` | `/api/institution/logo` | Admin | Upload institution logo image (PNG/JPG/WEBP ≤ 2 MB) |

## 2. Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Student or Company self-registration (blocks Admin/Faculty) |
| `POST` | `/api/auth/login` | Public | Authenticate user; returns access token & sets HTTP-only refresh cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotates refresh token and issues new access token |
| `POST` | `/api/auth/logout` | Cookie | Clears refresh token hash & HTTP-only cookie |
| `POST` | `/api/auth/forgot-password` | Public | Sends 15-min password reset email via Nodemailer |
| `POST` | `/api/auth/reset-password` | Public | Resets password and revokes active sessions |
| `GET` | `/api/auth/me` | Protected | Returns authenticated user + role profile |

## 3. Students (`/api/students`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/students/me` | Student | Get own full profile & recalculated completion % |
| `PUT` | `/api/students/me` | Student | Update personal, academic & professional details |
| `POST` | `/api/students/upload-resume` | Student | Upload or replace PDF resume (≤ 5 MB) |
| `POST` | `/api/students/me/analyze-resume` | Student | Parse PDF skills via `unpdf` & compare against active jobs |
| `GET` | `/api/students/me/resume/download` | Student | Stream resume (`?inline=true` for preview, default attachment) |
| `GET` | `/api/students` | Admin, Faculty | Search, filter & paginate students |
| `POST` | `/api/students` | Admin | Create student user + profile |
| `GET` | `/api/students/:id` | Admin, Faculty, Owner | View complete student profile |
| `GET` | `/api/students/:id/resume` | Admin, Faculty, Applicant Company | Download candidate resume PDF |
| `PUT` | `/api/students/:id` | Admin | Update student record or active state |
| `PATCH` | `/api/students/:id/verify` | Admin | Verify or revoke student verification |
| `DELETE` | `/api/students/:id` | Admin | Deactivate (`default`) or permanently delete (`?mode=permanent`) |

## 4. Companies (`/api/companies`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/companies/me` | Company | Get own company profile |
| `PUT` | `/api/companies/me` | Company | Update own company profile & HR contacts |
| `POST` | `/api/companies/me/logo` | Company | Upload company logo |
| `GET` | `/api/companies` | Admin, Student, Faculty | List & filter companies |
| `POST` | `/api/companies` | Admin | Create recruiter user + company |
| `GET` | `/api/companies/:id` | Protected | View company profile, jobs & placement history |
| `PUT` | `/api/companies/:id` | Admin, Owner | Update company profile |
| `PATCH` | `/api/companies/:id/approval` | Admin | Approve or reject company registration |
| `DELETE` | `/api/companies/:id` | Admin | Deactivate company account |

## 5. Faculty (`/api/faculty`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/faculty/assigned-students` | Faculty | List students assigned to the mentor |
| `PATCH` | `/api/faculty/students/:id/evaluation` | Faculty | Update mock interview score, aptitude score, feedback & recommendation |
| `GET` | `/api/faculty` | Admin | List faculty members |
| `POST` | `/api/faculty` | Admin | Create faculty user + profile |
| `PATCH` | `/api/faculty/:id/assign-students` | Admin | Assign students by IDs or department/graduation year |

## 6. Jobs (`/api/jobs`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/jobs` | Protected | Role-scoped jobs (Students receive live eligibility & match %) |
| `GET` | `/api/jobs/recommended` | Student | Top eligible jobs ranked by skill match |
| `POST` | `/api/jobs` | Company (Approved), Admin | Create job or internship posting |
| `GET` | `/api/jobs/:id` | Protected | Get job details (ownership enforced for companies) |
| `PUT` | `/api/jobs/:id` | Owner Company, Admin | Update job details or status |
| `PATCH` | `/api/jobs/:id/approval` | Admin | Approve or reject job posting |
| `DELETE` | `/api/jobs/:id` | Owner Company, Admin | Delete job (or close if applications exist) |

## 7. Applications (`/api/applications`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/applications` | Student | Apply online (eligibility + duplicate + offer-policy checked) |
| `GET` | `/api/applications/my` | Student | List student's applications |
| `PATCH` | `/api/applications/:id/withdraw` | Student | Withdraw active application prior to selection/rejection |
| `GET` | `/api/applications` | Admin, Owner Company | Search & filter applications |
| `GET` | `/api/applications/:id` | Admin, Owner Company, Owner Student | View timeline & eligibility snapshot |
| `PATCH` | `/api/applications/:id/status` | Admin, Owner Company | Move stage (`under_review`, `shortlisted`, `assessment`, `selected`, `rejected`) |

## 8. Interviews, Notifications, Announcements, Assessments & Analytics
- **Interviews (`/api/interviews`):** `POST /`, `GET /`, `GET /my`, `PUT /:id`, `DELETE /:id`
- **Notifications (`/api/notifications`):** `GET /`, `PATCH /:id/read`, `PATCH /read-all`
- **Announcements (`/api/announcements`):** `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Assessments (`/api/assessments`):** `GET /`, `GET /my`, `POST /attempt`
- **Analytics & Reports (`/api/analytics`):** `GET /admin`, `GET /student`, `GET /company`, `GET /faculty`, `GET /export?type=company|department|yearly&format=csv|pdf`

