const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { validate } = require('../middleware/validate');
const { inquiryLimiter } = require('../middleware/rateLimit');
const { notifyAdmins } = require('../utils/notify');

const router = express.Router();

async function getSettingsMap() {
  const rows = await query('SELECT setting_key, setting_value FROM website_settings');
  const map = {};
  for (const row of rows) {
    map[row.setting_key] = row.setting_value;
  }
  return map;
}

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getSettingsMap();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.get('/home', async (_req, res, next) => {
  try {
    const [
      settings,
      featuredPortfolios,
      latestPortfolios,
      popularPortfolios,
      services,
      featuredCourses,
      teachers,
      testimonials,
      counts,
    ] = await Promise.all([
      getSettingsMap(),
      query(
        `SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
         FROM portfolios p
         JOIN portfolio_categories pc ON pc.id = p.category_id
         WHERE p.is_published = 1 AND p.is_featured = 1
         ORDER BY p.created_at DESC LIMIT 6`
      ),
      query(
        `SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
         FROM portfolios p
         JOIN portfolio_categories pc ON pc.id = p.category_id
         WHERE p.is_published = 1
         ORDER BY p.created_at DESC LIMIT 6`
      ),
      query(
        `SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
         FROM portfolios p
         JOIN portfolio_categories pc ON pc.id = p.category_id
         WHERE p.is_published = 1 AND p.is_popular = 1
         ORDER BY p.views_count DESC LIMIT 6`
      ),
      query('SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC LIMIT 10'),
      query(
        `SELECT c.*, cc.name AS category_name, cc.slug AS category_slug,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
                (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id AND r.is_approved = 1) AS avg_rating,
                (SELECT GROUP_CONCAT(u.full_name SEPARATOR ', ')
                 FROM course_teachers ct JOIN users u ON u.id = ct.teacher_id
                 WHERE ct.course_id = c.id) AS instructor_names
         FROM courses c
         JOIN course_categories cc ON cc.id = c.category_id
         WHERE c.is_published = 1 AND c.is_featured = 1
         ORDER BY c.created_at DESC LIMIT 6`
      ),
      query(
        `SELECT u.id, u.full_name, u.avatar_url, tp.teacher_code, tp.headline, tp.bio,
                tp.subjects, tp.experience_years, tp.portfolio_url,
                (SELECT COUNT(*) FROM course_teachers ct WHERE ct.teacher_id = u.id) AS assigned_courses_count
         FROM users u
         JOIN roles r ON r.id = u.role_id
         JOIN teacher_profiles tp ON tp.user_id = u.id
         WHERE r.name = 'teacher' AND u.status = 'active' AND tp.is_archived = 0
         ORDER BY tp.is_featured DESC, u.created_at DESC LIMIT 8`
      ),
      query(
        `SELECT * FROM testimonials WHERE is_published = 1
         ORDER BY is_featured DESC, created_at DESC LIMIT 9`
      ),
      query(
        `SELECT
           (SELECT COUNT(*) FROM portfolios WHERE is_published = 1) AS total_videos,
           (SELECT COUNT(*) FROM courses WHERE is_published = 1) AS total_courses,
           (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'student') AS total_students,
           (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id JOIN teacher_profiles tp ON tp.user_id = u.id WHERE r.name = 'teacher' AND u.status = 'active' AND tp.is_archived = 0) AS total_teachers`
      ),
    ]);

    res.json({
      settings,
      featuredPortfolios,
      latestPortfolios,
      popularPortfolios,
      services,
      featuredCourses,
      teachers,
      testimonials,
      stats: counts[0],
    });
  } catch (err) {
    next(err);
  }
});

router.get('/services', async (_req, res, next) => {
  try {
    const services = await query('SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC');
    res.json({ services });
  } catch (err) {
    next(err);
  }
});

router.get('/teachers', async (_req, res, next) => {
  try {
    const teachers = await query(
      `SELECT u.id, u.full_name, u.avatar_url, tp.teacher_code, tp.headline, tp.bio,
              tp.subjects, tp.experience_years, tp.portfolio_url, tp.is_featured,
              (SELECT COUNT(*) FROM course_teachers ct WHERE ct.teacher_id = u.id) AS assigned_courses_count,
              (SELECT GROUP_CONCAT(c.title SEPARATOR ' | ')
               FROM course_teachers ct JOIN courses c ON c.id = ct.course_id
               WHERE ct.teacher_id = u.id AND c.is_published = 1) AS course_titles
       FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN teacher_profiles tp ON tp.user_id = u.id
       WHERE r.name = 'teacher' AND u.status = 'active' AND tp.is_archived = 0
       ORDER BY tp.is_featured DESC, u.created_at DESC`
    );
    res.json({ teachers });
  } catch (err) {
    next(err);
  }
});

router.get('/testimonials', async (_req, res, next) => {
  try {
    const testimonials = await query(
      'SELECT * FROM testimonials WHERE is_published = 1 ORDER BY is_featured DESC, created_at DESC'
    );
    res.json({ testimonials });
  } catch (err) {
    next(err);
  }
});

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().min(7).max(30).optional().or(z.literal('')),
  service_required: z.string().trim().min(2).max(150),
  budget: z.string().trim().max(80).optional().or(z.literal('')),
  project_description: z.string().trim().min(10).max(4000),
  reference_video_url: z.string().trim().max(500).optional().or(z.literal('')),
});

router.post('/inquiries', inquiryLimiter, validate(inquirySchema), async (req, res, next) => {
  try {
    const { name, email, phone, service_required, budget, project_description, reference_video_url } = req.body;
    const result = await query(
      `INSERT INTO inquiries (name, email, phone, service_required, budget, project_description, reference_video_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`,
      [name, email, phone || null, service_required, budget || null, project_description, reference_video_url || null]
    );
    await notifyAdmins({
      title: 'New Service Inquiry',
      message: `${name} requested "${service_required}" (${budget || 'Budget unspecified'}).`,
      type: 'inquiry',
      linkUrl: '/admin/inquiries',
    });
    res.status(201).json({
      id: result.insertId,
      message: 'Your inquiry has been submitted. Our studio team will respond shortly.',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/certificates/verify/:certificateCode', async (req, res, next) => {
  try {
    const code = req.params.certificateCode.trim().toUpperCase();
    const rows = await query(
      `SELECT c.certificate_code, c.student_name, c.course_name, c.teacher_name, c.issued_at, c.is_revoked,
              sp.student_code, co.slug AS course_slug, co.duration_label
       FROM certificates c
       LEFT JOIN student_profiles sp ON sp.user_id = c.student_id
       LEFT JOIN courses co ON co.id = c.course_id
       WHERE c.certificate_code = ? LIMIT 1`,
      [code]
    );
    if (rows.length === 0) {
      return res.status(404).json({ valid: false, error: 'Certificate not found' });
    }
    const cert = rows[0];
    res.json({
      valid: !cert.is_revoked,
      certificate: cert,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
