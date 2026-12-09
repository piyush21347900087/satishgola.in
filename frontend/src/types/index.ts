export type UserRole = 'super_admin' | 'teacher' | 'student';

export interface TeacherPermissions {
  can_upload_lessons: number | boolean;
  can_edit_courses: number | boolean;
  can_delete_lessons: number | boolean;
  can_publish_lessons: number | boolean;
  can_view_students: number | boolean;
  can_review_assignments: number | boolean;
  can_schedule_classes: number | boolean;
  can_manage_portfolio: number | boolean;
}

export interface User {
  id: number;
  full_name: string;
  email: string;
  username?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  status: 'active' | 'inactive' | 'suspended';
  role: UserRole;
  must_change_password?: number | boolean;
  last_login_at?: string | null;
  teacher_code?: string | null;
  student_code?: string | null;
  permissions?: TeacherPermissions;
}

export interface PortfolioCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  video_count?: number;
}

export interface PortfolioItem {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  title: string;
  slug: string;
  description?: string;
  video_source: 'youtube' | 'vimeo' | 'hosted';
  video_url: string;
  embed_id?: string | null;
  thumbnail_url?: string | null;
  duration?: string | null;
  client_name?: string | null;
  project_date?: string | null;
  tags?: string | null;
  is_featured: number | boolean;
  is_popular: number | boolean;
  is_published: number | boolean;
  views_count: number;
  created_at: string;
}

export interface ServiceItem {
  id: number;
  title: string;
  slug: string;
  short_description?: string;
  description?: string;
  icon?: string;
  starting_price: number;
  delivery_time?: string;
  features_json?: string[] | string;
  is_featured: number | boolean;
  is_active: number | boolean;
}

export interface CourseCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  course_count?: number;
}

export interface CourseItem {
  id: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  title: string;
  slug: string;
  subtitle?: string;
  description?: string;
  thumbnail_url?: string;
  preview_video_url?: string;
  price: number;
  discount_price?: number | null;
  is_free: number | boolean;
  skill_level: 'beginner' | 'intermediate' | 'advanced' | 'all_levels';
  language: string;
  duration_label?: string;
  completion_threshold_pct: number;
  is_featured: number | boolean;
  is_published: number | boolean;
  enrollment_count?: number;
  lesson_count?: number;
  avg_rating?: number | null;
  review_count?: number;
  instructor_names?: string | null;
  teacher_names?: string | null;
  revenue?: number;
}

export interface LessonItem {
  id: number;
  course_id: number;
  module_id: number;
  title: string;
  description?: string;
  lesson_type: 'video' | 'text' | 'assignment';
  video_source?: 'hosted' | 'youtube' | 'vimeo';
  video_url?: string | null;
  duration_seconds: number;
  content_text?: string | null;
  notes_pdf_url?: string | null;
  project_files_url?: string | null;
  is_free_preview: number | boolean;
  is_published?: number | boolean;
  is_locked?: boolean;
  sort_order: number;
  progress?: {
    is_completed: number | boolean;
    watched_seconds: number;
    last_position_seconds: number;
  };
}

export interface CourseModule {
  id: number;
  course_id: number;
  title: string;
  description?: string;
  sort_order: number;
  lessons: LessonItem[];
}

export interface TeacherSummary {
  id: number;
  full_name: string;
  email?: string;
  username?: string;
  phone?: string;
  avatar_url?: string | null;
  status?: string;
  teacher_code: string;
  headline?: string | null;
  bio?: string | null;
  subjects?: string | null;
  experience_years: number;
  portfolio_url?: string | null;
  assigned_courses_count?: number;
  course_count?: number;
  student_count?: number;
  course_titles?: string | null;
  is_featured?: number | boolean;
  is_archived?: number | boolean;
  last_login_at?: string | null;
  created_at?: string;
  can_upload_lessons?: number | boolean;
  can_edit_courses?: number | boolean;
  can_delete_lessons?: number | boolean;
  can_publish_lessons?: number | boolean;
  can_view_students?: number | boolean;
  can_review_assignments?: number | boolean;
  can_schedule_classes?: number | boolean;
  can_manage_portfolio?: number | boolean;
}

export interface TestimonialItem {
  id: number;
  name: string;
  role_title?: string;
  company?: string;
  avatar_url?: string;
  rating: number;
  quote: string;
  course_name?: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  link_url?: string | null;
  is_read: number | boolean;
  created_at: string;
}
