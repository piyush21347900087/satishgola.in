# Installation Guide — Creative Editor Academy

## Prerequisites
- **Node.js** v20+ (tested on Node v25.8.1) and **npm** v10+
- **MySQL Server 8.0** running locally or remotely

## Step 1: Configure Environment Variables
Copy `backend/.env.example` to `backend/.env`:
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env` and set:
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET` (minimum 32-64 random characters)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (from your Razorpay Dashboard)
- `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` for your initial Super Admin account

## Step 2: Install Dependencies & Initialize MySQL Database
```bash
cd backend
npm install
npm run db:init
```
`npm run db:init` creates the `creative_editor_academy` database, all 27 relational tables, roles, 12 portfolio categories, 14 course categories, 10 editing services, default website settings, showcase portfolio videos, sample courses, and the Super Admin account.

## Step 3: Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

## Step 4: Run in Development
Terminal 1 (Backend API on port 5000):
```bash
cd backend
npm run dev
```
Terminal 2 (Frontend Vite dev server on port 5173):
```bash
cd frontend
npm run dev
```

## Step 5: Verify Setup
- Open `http://localhost:5173` for the Public Website.
- Log in to Super Admin at `http://localhost:5173/admin/login` using `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
- Create Teacher accounts at `/admin/teachers/create` to generate unique Teacher IDs (`TEACHER-2026-0001`, etc.).
- Register Students at `http://localhost:5173/student/register`.
