# Creative Editor Academy — REST API Documentation

Base URL: `/api`

Authentication uses JWT delivered via `httpOnly` cookie (`cea_token`) and/or `Authorization: Bearer <token>` header.

## 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new Student account (auto-generates `STUDENT-YYYY-NNNN`).
- `POST /api/auth/login` — Login using email, username, Teacher ID (`TEACHER-YYYY-NNNN`), or Student ID. Optional `expectedRole` enforces portal-specific login.
- `POST /api/auth/logout` — Clears auth cookie.
- `GET /api/auth/me` — Returns authenticated user, profile, and teacher permissions.
- `POST /api/auth/forgot-password` — Generates time-limited reset token and sends email if SMTP is configured.
- `POST /api/auth/reset-password` — Consumes reset token and updates password hash.
- `POST /api/auth/change-password` — Authenticated password change.

## 2. Public Endpoints (`/api/public`, `/api/portfolios`, `/api/courses`)
- `GET /api/public/settings` — Public website configuration map.
- `GET /api/public/home` — Homepage aggregate payload (featured/latest/popular portfolios, services, featured courses, teachers, testimonials, live counts).
- `GET /api/public/services` — Active editing services.
- `GET /api/public/teachers` — Active, non-archived teachers.
- `GET /api/public/testimonials` — Published testimonials.
- `POST /api/public/inquiries` — Submit service/contact inquiry (rate-limited).
- `GET /api/public/certificates/verify/:certificateCode` — Public certificate verification.
- `GET /api/portfolios/categories` — All 12 portfolio categories with video counts.
- `GET /api/portfolios` — Paginated portfolio search & filter (`category`, `search`, `featured`, `popular`).
- `GET /api/portfolios/:slug` — Video details, view counter increment, and related videos.
- `GET /api/courses/categories` — All 14 course categories.
- `GET /api/courses` — Searchable/filterable course catalog (`category`, `level`, `pricing`, `search`).
- `GET /api/courses/:slug` — Course details, curriculum (locked lessons stripped of media URLs for unenrolled visitors), instructors, and reviews.

## 3. Super Admin Endpoints (`/api/admin`) — Role: `super_admin`
- `GET /api/admin/overview` — Dashboard counts, revenue, recent registrations, purchases, and inquiries.
- `GET /api/admin/teachers/next-code` — Preview next `TEACHER-YYYY-NNNN` ID.
- `GET /api/admin/teachers` — List/filter/search teachers.
- `POST /api/admin/teachers` — Create teacher with auto/custom Teacher ID, temporary password, courses, and permissions.
- `GET /api/admin/teachers/:id` — Detailed teacher profile, assigned courses, students, and audit logs.
- `PUT /api/admin/teachers/:id` — Update profile, Teacher ID, status, archive state, and course assignments.
- `PUT /api/admin/teachers/:id/permissions` — Update 8 granular permissions.
- `POST /api/admin/teachers/:id/reset-password` — Generate new temporary password.
- `DELETE /api/admin/teachers/:id` — Archive or permanently delete (`?permanent=true`).
- `GET /api/admin/teachers/export/csv` — CSV export.
- `GET/POST/PUT/DELETE /api/admin/courses`, `/modules`, `/lessons` — Full course & curriculum CRUD.
- `GET/PATCH/POST /api/admin/students`, `/enrollments`, `/assignments`, `/payments`, `/certificates`, `/inquiries`, `/settings`, `/services`, `/testimonials`, `/audit-logs`.

## 4. Teacher Endpoints (`/api/teacher`) — Role: `teacher`
- `GET /api/teacher/dashboard` — Teacher ID, stats, assigned courses, recent enrollments, upcoming live classes.
- `PUT /api/teacher/profile` — Update permitted profile fields.
- `GET /api/teacher/courses`, `GET /api/teacher/courses/:id`, `PUT /api/teacher/courses/:id` (`can_edit_courses`).
- `POST /api/teacher/courses/:id/modules`, `POST /api/teacher/courses/:id/lessons`, `PUT /api/teacher/lessons/:lessonId` (`can_upload_lessons`), `DELETE /api/teacher/lessons/:lessonId` (`can_delete_lessons`).
- `GET /api/teacher/students` (`can_view_students`).
- `POST /api/teacher/courses/:id/announcements`, `POST /api/teacher/questions/:questionId/answer`.
- `GET/POST /api/teacher/assignments`, `PUT /api/teacher/submissions/:submissionId/grade` (`can_review_assignments`).
- `GET/POST/PATCH /api/teacher/live-classes` (`can_schedule_classes`).

## 5. Student Endpoints (`/api/student`, `/api/payments`, `/api/certificates`) — Role: `student`
- `GET /api/student/dashboard`, `/my-courses`, `/learn/:courseId`.
- `POST /api/student/learn/:courseId/lessons/:lessonId/progress` — Updates playback/completion and auto-issues certificate when completion threshold is reached.
- `POST /api/student/learn/:courseId/questions`, `POST /api/student/courses/:courseId/review`.
- `GET /api/student/assignments`, `POST /api/student/assignments/:assignmentId/submit`.
- `GET /api/student/live-classes`, `/certificates`, `/payments`, `/notifications`, `PUT /api/student/profile`.
- `POST /api/payments/enroll-free`, `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/webhook`, `GET /api/payments/:id/receipt`.
- `GET /api/certificates/:certificateCode/pdf` — Authenticated PDF download.
