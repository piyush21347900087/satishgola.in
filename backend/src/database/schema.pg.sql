-- Creative Editor Academy - PostgreSQL Schema (Render / Cloud Postgres compatible)
-- Mirrors all 27 tables of schema.sql

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(32) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  username VARCHAR(100) NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  must_change_password SMALLINT NOT NULL DEFAULT 0,
  last_login_at TIMESTAMPTZ NULL,
  reset_token_hash VARCHAR(255) NULL,
  reset_token_expires_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role_id, status);

CREATE TABLE IF NOT EXISTS teacher_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  teacher_code VARCHAR(50) NOT NULL UNIQUE,
  headline VARCHAR(200) NULL,
  bio TEXT NULL,
  subjects TEXT NULL,
  experience_years INTEGER NOT NULL DEFAULT 0,
  portfolio_url VARCHAR(500) NULL,
  is_featured SMALLINT NOT NULL DEFAULT 1,
  is_archived SMALLINT NOT NULL DEFAULT 0,
  created_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  student_code VARCHAR(50) NOT NULL UNIQUE,
  bio TEXT NULL,
  skill_level VARCHAR(20) NOT NULL DEFAULT 'beginner' CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  city VARCHAR(120) NULL,
  country VARCHAR(120) NULL DEFAULT 'India',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teacher_permissions (
  id BIGSERIAL PRIMARY KEY,
  teacher_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  can_upload_lessons SMALLINT NOT NULL DEFAULT 1,
  can_edit_courses SMALLINT NOT NULL DEFAULT 0,
  can_delete_lessons SMALLINT NOT NULL DEFAULT 0,
  can_publish_lessons SMALLINT NOT NULL DEFAULT 0,
  can_view_students SMALLINT NOT NULL DEFAULT 1,
  can_review_assignments SMALLINT NOT NULL DEFAULT 1,
  can_schedule_classes SMALLINT NOT NULL DEFAULT 1,
  can_manage_portfolio SMALLINT NOT NULL DEFAULT 0,
  updated_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portfolio_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  slug VARCHAR(140) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portfolios (
  id BIGSERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES portfolio_categories(id) ON DELETE RESTRICT,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  description TEXT NULL,
  video_source VARCHAR(20) NOT NULL DEFAULT 'youtube' CHECK (video_source IN ('youtube', 'vimeo', 'hosted')),
  video_url VARCHAR(500) NOT NULL,
  embed_id VARCHAR(120) NULL,
  thumbnail_url VARCHAR(500) NULL,
  duration VARCHAR(30) NULL,
  client_name VARCHAR(150) NULL,
  project_date DATE NULL,
  tags VARCHAR(300) NULL,
  is_featured SMALLINT NOT NULL DEFAULT 0,
  is_popular SMALLINT NOT NULL DEFAULT 0,
  is_published SMALLINT NOT NULL DEFAULT 1,
  views_count INTEGER NOT NULL DEFAULT 0,
  created_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  slug VARCHAR(170) NOT NULL UNIQUE,
  short_description VARCHAR(300) NULL,
  description TEXT NULL,
  icon VARCHAR(60) NULL,
  starting_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  delivery_time VARCHAR(80) NULL,
  features_json JSONB NULL,
  is_featured SMALLINT NOT NULL DEFAULT 1,
  is_active SMALLINT NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  slug VARCHAR(170) NOT NULL UNIQUE,
  description VARCHAR(300) NULL,
  icon VARCHAR(60) NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courses (
  id BIGSERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES course_categories(id) ON DELETE RESTRICT,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  subtitle VARCHAR(300) NULL,
  description TEXT NULL,
  thumbnail_url VARCHAR(500) NULL,
  preview_video_url VARCHAR(500) NULL,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  discount_price NUMERIC(10, 2) NULL,
  is_free SMALLINT NOT NULL DEFAULT 0,
  skill_level VARCHAR(20) NOT NULL DEFAULT 'all_levels' CHECK (skill_level IN ('beginner', 'intermediate', 'advanced', 'all_levels')),
  language VARCHAR(60) NOT NULL DEFAULT 'English / Hindi',
  duration_label VARCHAR(60) NULL,
  completion_threshold_pct SMALLINT NOT NULL DEFAULT 100,
  is_featured SMALLINT NOT NULL DEFAULT 0,
  is_published SMALLINT NOT NULL DEFAULT 0,
  created_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_teachers (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  teacher_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_primary SMALLINT NOT NULL DEFAULT 1,
  assigned_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, teacher_id)
);

CREATE TABLE IF NOT EXISTS course_modules (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lessons (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  module_id BIGINT NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(240) NULL,
  description TEXT NULL,
  lesson_type VARCHAR(20) NOT NULL DEFAULT 'video' CHECK (lesson_type IN ('video', 'text', 'assignment')),
  video_source VARCHAR(20) NULL DEFAULT 'hosted' CHECK (video_source IN ('hosted', 'youtube', 'vimeo')),
  video_url VARCHAR(500) NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  content_text TEXT NULL,
  notes_pdf_url VARCHAR(500) NULL,
  project_files_url VARCHAR(500) NULL,
  is_free_preview SMALLINT NOT NULL DEFAULT 0,
  is_published SMALLINT NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  receipt_number VARCHAR(80) NOT NULL UNIQUE,
  gateway VARCHAR(20) NOT NULL DEFAULT 'razorpay' CHECK (gateway IN ('razorpay', 'free', 'manual')),
  razorpay_order_id VARCHAR(120) NULL UNIQUE,
  razorpay_payment_id VARCHAR(120) NULL UNIQUE,
  razorpay_signature VARCHAR(255) NULL,
  amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  status VARCHAR(20) NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
  failure_reason VARCHAR(500) NULL,
  refund_id VARCHAR(120) NULL,
  refunded_at TIMESTAMPTZ NULL,
  paid_at TIMESTAMPTZ NULL,
  metadata_json JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enrollments (
  id BIGSERIAL PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  payment_id BIGINT NULL REFERENCES payments(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'suspended', 'refunded')),
  progress_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  id BIGSERIAL PRIMARY KEY,
  enrollment_id BIGINT NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_completed SMALLINT NOT NULL DEFAULT 0,
  watched_seconds INTEGER NOT NULL DEFAULT 0,
  last_position_seconds INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  module_id BIGINT NULL REFERENCES course_modules(id) ON DELETE SET NULL,
  teacher_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  instructions TEXT NOT NULL,
  reference_file_url VARCHAR(500) NULL,
  max_marks INTEGER NOT NULL DEFAULT 100,
  due_date TIMESTAMPTZ NULL,
  is_published SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id BIGSERIAL PRIMARY KEY,
  assignment_id BIGINT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  submission_text TEXT NULL,
  video_url VARCHAR(500) NULL,
  attachment_url VARCHAR(500) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'graded', 'resubmit')),
  marks INTEGER NULL,
  feedback TEXT NULL,
  graded_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  graded_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assignment_id, student_id)
);

CREATE TABLE IF NOT EXISTS live_classes (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  teacher_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  meeting_provider VARCHAR(30) NOT NULL DEFAULT 'zoom' CHECK (meeting_provider IN ('zoom', 'google_meet', 'jitsi', 'custom')),
  meeting_link VARCHAR(500) NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'completed', 'cancelled')),
  recording_url VARCHAR(500) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificates (
  id BIGSERIAL PRIMARY KEY,
  certificate_code VARCHAR(80) NOT NULL UNIQUE,
  student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  teacher_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  student_name VARCHAR(150) NOT NULL,
  course_name VARCHAR(200) NOT NULL,
  teacher_name VARCHAR(150) NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_revoked SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL,
  comment TEXT NULL,
  is_approved SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, student_id)
);

CREATE TABLE IF NOT EXISTS testimonials (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  role_title VARCHAR(150) NULL,
  company VARCHAR(150) NULL,
  avatar_url VARCHAR(500) NULL,
  rating SMALLINT NOT NULL DEFAULT 5,
  quote TEXT NOT NULL,
  course_name VARCHAR(200) NULL,
  is_featured SMALLINT NOT NULL DEFAULT 1,
  is_published SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(30) NULL,
  service_required VARCHAR(150) NOT NULL,
  budget VARCHAR(80) NULL,
  project_description TEXT NOT NULL,
  reference_video_url VARCHAR(500) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'in_progress', 'closed')),
  admin_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(60) NOT NULL DEFAULT 'info',
  link_url VARCHAR(300) NULL,
  is_read SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS website_settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(120) NOT NULL UNIQUE,
  setting_value TEXT NULL,
  setting_group VARCHAR(60) NOT NULL DEFAULT 'general',
  updated_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(80) NULL,
  entity_id VARCHAR(80) NULL,
  details_json JSONB NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(255) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_questions (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id BIGINT NULL REFERENCES lessons(id) ON DELETE SET NULL,
  student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NULL,
  answered_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  answered_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
