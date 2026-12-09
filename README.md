# Creative Editor Academy

**Complete Video Editing Portfolio, Online Learning & Multi-Role Management Platform**

Creative Editor Academy is a full-stack production platform uniting four interconnected systems on a single centralized Node.js/Express REST API and MySQL 8.0 database:

1. **Public Website** — Luxury dark studio aesthetic with dynamic portfolio showcase, 12 video categories, 14 course tracks, editing services, teacher profiles, testimonials, service inquiries, WhatsApp integration, and online certificate verification.
2. **Super Admin Panel (`/admin/login`, `/admin/dashboard`)** — Executive analytics, Teacher ID Management System (`TEACHER-2026-0001`), granular 8-flag teacher permissions, course/curriculum builder, portfolio management, student management, Razorpay transaction & refund ledger, certificate issuance/revocation, inquiry triage, and dynamic website settings.
3. **Teacher Panel (`/teacher/login`, `/teacher/dashboard`)** — Teacher ID login, assigned course & module management, video/PDF/project file uploads, assignment creation & grading, live class scheduling (Zoom/Google Meet/Jitsi), student progress tracking, and Q&A.
4. **Student Panel (`/student/login`, `/student/register`, `/student/dashboard`)** — Automatic `STUDENT-2026-0001` IDs, Razorpay checkout & free course enrollment, protected classroom video player with progress & playback tracking, assignment submissions, live class access, automatic PDF certificates, and payment receipts.

## Project Structure

- `backend/` — Node.js + Express REST API, MySQL 8.0 schema & seed initializer, JWT + RBAC middleware, Razorpay integration, PDFKit certificates/receipts, Multer uploads.
- `frontend/` — React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide React.
- `docs/` — API documentation (`API.md`), Installation Guide (`INSTALLATION.md`), Deployment Guide (`DEPLOYMENT.md`).

## Quick Start

1. Configure `backend/.env` from `backend/.env.example` with your MySQL credentials, JWT secret, and Razorpay keys.
2. Initialize MySQL schema & seed data:
   ```bash
   cd backend
   npm install
   npm run db:init
   npm run dev
   ```
3. Start the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Access:
   - Public Website: `http://localhost:5173`
   - Super Admin Panel: `http://localhost:5173/admin/login`
   - Teacher Portal: `http://localhost:5173/teacher/login`
   - Student Portal: `http://localhost:5173/student/login`

See [docs/INSTALLATION.md](docs/INSTALLATION.md), [docs/API.md](docs/API.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full details.
