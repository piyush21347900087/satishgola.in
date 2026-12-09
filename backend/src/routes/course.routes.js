const express = require('express');
const { query } = require('../config/db');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await query(
      `SELECT cc.*,
              (SELECT COUNT(*) FROM courses c WHERE c.category_id = cc.id AND c.is_published = 1) AS course_count
       FROM course_categories cc
       ORDER BY cc.sort_order ASC, cc.name ASC`
    );
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));
    const offset = (page - 1) * limit;
    const { category, search, level, pricing, featured } = req.query;

    const where = ['c.is_published = 1'];
    const params = [];

    if (category && category !== 'all') {
      where.push('cc.slug = ?');
      params.push(category);
    }
    if (level && level !== 'all') {
      where.push('c.skill_level = ?');
      params.push(level);
    }
    if (pricing === 'free') {
      where.push('c.is_free = 1');
    } else if (pricing === 'paid') {
      where.push('c.is_free = 0');
    }
    if (featured === 'true') {
      where.push('c.is_featured = 1');
    }
    if (search) {
      where.push('(c.title LIKE ? OR c.subtitle LIKE ? OR c.description LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const whereClause = `WHERE ${where.join(' AND ')}`;
    const countRows = await query(
      `SELECT COUNT(*) AS total
       FROM courses c
       JOIN course_categories cc ON cc.id = c.category_id
       ${whereClause}`,
      params
    );

    const courses = await query(
      `SELECT c.*, cc.name AS category_name, cc.slug AS category_slug,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.is_published = 1) AS lesson_count,
              (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id AND r.is_approved = 1) AS avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.course_id = c.id AND r.is_approved = 1) AS review_count,
              (SELECT GROUP_CONCAT(u.full_name SEPARATOR ', ')
               FROM course_teachers ct JOIN users u ON u.id = ct.teacher_id
               WHERE ct.course_id = c.id) AS instructor_names
       FROM courses c
       JOIN course_categories cc ON cc.id = c.category_id
       ${whereClause}
       ORDER BY c.is_featured DESC, c.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    res.json({
      courses,
      pagination: {
        page,
        limit,
        total: countRows[0].total,
        totalPages: Math.max(1, Math.ceil(countRows[0].total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', optionalAuth, async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT c.*, cc.name AS category_name, cc.slug AS category_slug,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
              (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id AND r.is_approved = 1) AS avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.course_id = c.id AND r.is_approved = 1) AS review_count
       FROM courses c
       JOIN course_categories cc ON cc.id = c.category_id
       WHERE c.slug = ? LIMIT 1`,
      [req.params.slug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }
    const course = rows[0];
    if (!course.is_published && req.user?.role !== 'super_admin') {
      return res.status(404).json({ error: 'Course not found' });
    }

    const [teachers, modules, lessons, reviews] = await Promise.all([
      query(
        `SELECT u.id, u.full_name, u.avatar_url, tp.teacher_code, tp.headline, tp.bio, tp.experience_years, ct.is_primary
         FROM course_teachers ct
         JOIN users u ON u.id = ct.teacher_id
         JOIN teacher_profiles tp ON tp.user_id = u.id
         WHERE ct.course_id = ?`,
        [course.id]
      ),
      query('SELECT * FROM course_modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC', [course.id]),
      query(
        `SELECT id, module_id, title, description, lesson_type, video_source, video_url,
                duration_seconds, notes_pdf_url, project_files_url, is_free_preview, sort_order
         FROM lessons
         WHERE course_id = ? AND is_published = 1
         ORDER BY sort_order ASC, id ASC`,
        [course.id]
      ),
      query(
        `SELECT r.*, u.full_name AS student_name, u.avatar_url AS student_avatar
         FROM reviews r
         JOIN users u ON u.id = r.student_id
         WHERE r.course_id = ? AND r.is_approved = 1
         ORDER BY r.created_at DESC LIMIT 20`,
        [course.id]
      ),
    ]);

    let isEnrolled = false;
    if (req.user) {
      if (req.user.role === 'student') {
        const enr = await query(
          `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('active', 'completed') LIMIT 1`,
          [req.user.id, course.id]
        );
        isEnrolled = enr.length > 0;
      } else if (req.user.role === 'super_admin') {
        isEnrolled = true;
      } else if (req.user.role === 'teacher') {
        const ct = await query('SELECT id FROM course_teachers WHERE teacher_id = ? AND course_id = ? LIMIT 1', [
          req.user.id,
          course.id,
        ]);
        isEnrolled = ct.length > 0;
      }
    }

    // Security: strip private lesson video/material URLs if visitor is not enrolled & not free preview
    const safeLessons = lessons.map((l) => {
      const unlocked = isEnrolled || Boolean(l.is_free_preview);
      return {
        ...l,
        is_locked: !unlocked,
        video_url: unlocked ? l.video_url : null,
        notes_pdf_url: unlocked ? l.notes_pdf_url : null,
        project_files_url: unlocked ? l.project_files_url : null,
      };
    });

    const structuredModules = modules.map((m) => ({
      ...m,
      lessons: safeLessons.filter((l) => l.module_id === m.id),
    }));

    res.json({
      course,
      teachers,
      modules: structuredModules,
      reviews,
      isEnrolled,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
