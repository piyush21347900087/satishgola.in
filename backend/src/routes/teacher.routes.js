const express = require('express');
const { query } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const {
  requireRole,
  requireTeacherPermission,
  ensureTeacherAssignedToCourse,
} = require('../middleware/rbac');
const { createNotification } = require('../utils/notify');
const { logAudit } = require('../utils/audit');
const { slugify } = require('../utils/csvExport');

const router = express.Router();

router.use(requireAuth, requireRole('teacher'));

// ===================== TEACHER DASHBOARD =====================
router.get('/dashboard', async (req, res, next) => {
  try {
    const teacherId = req.user.id;
    const [[profile]] = await query(
      `SELECT u.id, u.full_name, u.email, u.username, u.phone, u.avatar_url, u.status, u.must_change_password,
              tp.teacher_code, tp.headline, tp.bio, tp.subjects, tp.experience_years, tp.portfolio_url
       FROM users u
       JOIN teacher_profiles tp ON tp.user_id = u.id
       WHERE u.id = ? LIMIT 1`,
      [teacherId]
    );

    const assignedCourses = await query(
      `SELECT c.*, cc.name AS category_name,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
              (SELECT ROUND(AVG(e.progress_pct), 1) FROM enrollments e WHERE e.course_id = c.id) AS avg_completion
       FROM course_teachers ct
       JOIN courses c ON c.id = ct.course_id
       JOIN course_categories cc ON cc.id = c.category_id
       WHERE ct.teacher_id = ?
       ORDER BY c.created_at DESC`,
      [teacherId]
    );

    const [[stats]] = await query(
      `SELECT
         (SELECT COUNT(*) FROM course_teachers WHERE teacher_id = ?) AS total_courses,
         (SELECT COUNT(DISTINCT e.student_id) FROM enrollments e JOIN course_teachers ct ON ct.course_id = e.course_id WHERE ct.teacher_id = ?) AS total_students,
         (SELECT COUNT(*) FROM lessons l JOIN course_teachers ct ON ct.course_id = l.course_id WHERE ct.teacher_id = ?) AS total_lessons,
         (SELECT COUNT(*) FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id WHERE a.teacher_id = ? AND s.status = 'submitted') AS pending_reviews`,
      [teacherId, teacherId, teacherId, teacherId]
    );

    const [recentEnrollments, upcomingClasses, notifications] = await Promise.all([
      query(
        `SELECT e.enrolled_at, e.progress_pct, u.full_name AS student_name, sp.student_code, c.title AS course_title
         FROM enrollments e
         JOIN course_teachers ct ON ct.course_id = e.course_id
         JOIN courses c ON c.id = e.course_id
         JOIN users u ON u.id = e.student_id
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
         WHERE ct.teacher_id = ?
         ORDER BY e.enrolled_at DESC LIMIT 8`,
        [teacherId]
      ),
      query(
        `SELECT lc.*, c.title AS course_title
         FROM live_classes lc
         JOIN courses c ON c.id = lc.course_id
         WHERE lc.teacher_id = ? AND lc.scheduled_at >= NOW() AND lc.status != 'cancelled'
         ORDER BY lc.scheduled_at ASC LIMIT 5`,
        [teacherId]
      ),
      query(
        'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
        [teacherId]
      ),
    ]);

    res.json({
      profile,
      permissions: req.user.permissions,
      stats,
      assignedCourses,
      recentEnrollments,
      upcomingClasses,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

// ===================== TEACHER PROFILE =====================
router.put('/profile', async (req, res, next) => {
  try {
    const teacherId = req.user.id;
    const { full_name, phone, avatar_url, headline, bio, portfolio_url } = req.body;
    await query(
      `UPDATE users SET
         full_name = COALESCE(?, full_name),
         phone = COALESCE(?, phone),
         avatar_url = COALESCE(?, avatar_url)
       WHERE id = ?`,
      [full_name || null, phone !== undefined ? phone : null, avatar_url !== undefined ? avatar_url : null, teacherId]
    );
    await query(
      `UPDATE teacher_profiles SET
         headline = COALESCE(?, headline),
         bio = COALESCE(?, bio),
         portfolio_url = COALESCE(?, portfolio_url)
       WHERE user_id = ?`,
      [headline !== undefined ? headline : null, bio !== undefined ? bio : null, portfolio_url !== undefined ? portfolio_url : null, teacherId]
    );
    res.json({ message: 'Profile updated' });
  } catch (err) {
    next(err);
  }
});

// ===================== ASSIGNED COURSES, MODULES & LESSONS =====================
router.get('/courses', async (req, res, next) => {
  try {
    const courses = await query(
      `SELECT c.*, cc.name AS category_name,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count
       FROM course_teachers ct
       JOIN courses c ON c.id = ct.course_id
       JOIN course_categories cc ON cc.id = c.category_id
       WHERE ct.teacher_id = ?
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    res.json({ courses });
  } catch (err) {
    next(err);
  }
});

router.get('/courses/:id', async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, courseId);
    if (!assigned) {
      return res.status(403).json({ error: 'You are not assigned to this course' });
    }
    const [courses, modules, lessons, questions] = await Promise.all([
      query('SELECT * FROM courses WHERE id = ? LIMIT 1', [courseId]),
      query('SELECT * FROM course_modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC', [courseId]),
      query('SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC', [courseId]),
      query(
        `SELECT q.*, u.full_name AS student_name, l.title AS lesson_title
         FROM course_questions q
         JOIN users u ON u.id = q.student_id
         LEFT JOIN lessons l ON l.id = q.lesson_id
         WHERE q.course_id = ?
         ORDER BY q.created_at DESC`,
        [courseId]
      ),
    ]);
    res.json({ course: courses[0], modules, lessons, questions });
  } catch (err) {
    next(err);
  }
});

router.put('/courses/:id', requireTeacherPermission('can_edit_courses'), async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, courseId);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    const { subtitle, description, duration_label } = req.body;
    await query(
      'UPDATE courses SET subtitle = COALESCE(?, subtitle), description = COALESCE(?, description), duration_label = COALESCE(?, duration_label) WHERE id = ?',
      [subtitle ?? null, description ?? null, duration_label ?? null, courseId]
    );
    res.json({ message: 'Course details updated' });
  } catch (err) {
    next(err);
  }
});

router.post('/courses/:id/modules', requireTeacherPermission('can_upload_lessons'), async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, courseId);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    const { title, description, sort_order } = req.body;
    const result = await query(
      'INSERT INTO course_modules (course_id, title, description, sort_order) VALUES (?, ?, ?, ?)',
      [courseId, title, description || null, Number(sort_order || 1)]
    );
    res.status(201).json({ id: result.insertId, message: 'Module created' });
  } catch (err) {
    next(err);
  }
});

router.post('/courses/:id/lessons', requireTeacherPermission('can_upload_lessons'), async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, courseId);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    const b = req.body;
    const canPublish = Boolean(req.user.permissions?.can_publish_lessons);
    const isPublished = canPublish && b.is_published !== false ? 1 : 0;

    const result = await query(
      `INSERT INTO lessons
       (course_id, module_id, title, slug, description, lesson_type, video_source, video_url, duration_seconds, content_text, notes_pdf_url, project_files_url, is_free_preview, is_published, sort_order, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        b.module_id,
        b.title,
        `${slugify(b.title)}-${Date.now().toString(36)}`,
        b.description || null,
        b.lesson_type || 'video',
        b.video_source || 'hosted',
        b.video_url || null,
        Number(b.duration_seconds || 0),
        b.content_text || null,
        b.notes_pdf_url || null,
        b.project_files_url || null,
        b.is_free_preview ? 1 : 0,
        isPublished,
        Number(b.sort_order || 1),
        req.user.id,
      ]
    );

    if (isPublished) {
      const enrolled = await query(
        `SELECT e.student_id, u.email FROM enrollments e JOIN users u ON u.id = e.student_id
         WHERE e.course_id = ? AND e.status = 'active'`,
        [courseId]
      );
      for (const s of enrolled) {
        await createNotification({
          userId: s.student_id,
          title: 'New Lesson Available',
          message: `A new lesson "${b.title}" has been added to your course.`,
          type: 'lesson',
          linkUrl: `/student/learn/${courseId}`,
        });
      }
    }

    await logAudit({ userId: req.user.id, action: 'TEACHER_LESSON_CREATED', entityType: 'lesson', entityId: result.insertId, req });
    res.status(201).json({ id: result.insertId, is_published: isPublished, message: 'Lesson created' });
  } catch (err) {
    next(err);
  }
});

router.put('/lessons/:lessonId', requireTeacherPermission('can_upload_lessons'), async (req, res, next) => {
  try {
    const lessonId = Number(req.params.lessonId);
    const rows = await query('SELECT * FROM lessons WHERE id = ? LIMIT 1', [lessonId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Lesson not found' });
    const lesson = rows[0];

    const assigned = await ensureTeacherAssignedToCourse(req.user.id, lesson.course_id);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    const b = req.body;
    const canPublish = Boolean(req.user.permissions?.can_publish_lessons);
    const nextPublished = b.is_published !== undefined
      ? (canPublish ? (b.is_published ? 1 : 0) : lesson.is_published)
      : lesson.is_published;

    await query(
      `UPDATE lessons SET
         title = ?, description = ?, video_source = ?, video_url = ?, duration_seconds = ?,
         content_text = ?, notes_pdf_url = ?, project_files_url = ?, sort_order = ?, is_published = ?
       WHERE id = ?`,
      [
        b.title ?? lesson.title,
        b.description !== undefined ? b.description : lesson.description,
        b.video_source ?? lesson.video_source,
        b.video_url !== undefined ? b.video_url : lesson.video_url,
        b.duration_seconds !== undefined ? Number(b.duration_seconds) : lesson.duration_seconds,
        b.content_text !== undefined ? b.content_text : lesson.content_text,
        b.notes_pdf_url !== undefined ? b.notes_pdf_url : lesson.notes_pdf_url,
        b.project_files_url !== undefined ? b.project_files_url : lesson.project_files_url,
        b.sort_order !== undefined ? Number(b.sort_order) : lesson.sort_order,
        nextPublished,
        lessonId,
      ]
    );
    res.json({ message: 'Lesson updated' });
  } catch (err) {
    next(err);
  }
});

router.delete('/lessons/:lessonId', requireTeacherPermission('can_delete_lessons'), async (req, res, next) => {
  try {
    const lessonId = Number(req.params.lessonId);
    const rows = await query('SELECT course_id FROM lessons WHERE id = ? LIMIT 1', [lessonId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Lesson not found' });
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, rows[0].course_id);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    await query('DELETE FROM lessons WHERE id = ?', [lessonId]);
    res.json({ message: 'Lesson deleted' });
  } catch (err) {
    next(err);
  }
});

// ===================== STUDENTS & Q&A =====================
router.get('/students', requireTeacherPermission('can_view_students'), async (req, res, next) => {
  try {
    const students = await query(
      `SELECT u.id, u.full_name, u.email, u.avatar_url, sp.student_code,
              c.id AS course_id, c.title AS course_title, e.progress_pct, e.status AS enrollment_status, e.enrolled_at,
              (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.enrollment_id = e.id AND lp.is_completed = 1) AS completed_lessons
       FROM enrollments e
       JOIN course_teachers ct ON ct.course_id = e.course_id
       JOIN courses c ON c.id = e.course_id
       JOIN users u ON u.id = e.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       WHERE ct.teacher_id = ?
       ORDER BY e.enrolled_at DESC`,
      [req.user.id]
    );
    res.json({ students });
  } catch (err) {
    next(err);
  }
});

router.post('/courses/:id/announcements', async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, courseId);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    const { title, message } = req.body;
    const students = await query(
      `SELECT e.student_id, u.email FROM enrollments e JOIN users u ON u.id = e.student_id
       WHERE e.course_id = ? AND e.status = 'active'`,
      [courseId]
    );
    for (const s of students) {
      await createNotification({
        userId: s.student_id,
        title: title || 'Course Announcement',
        message,
        type: 'announcement',
        linkUrl: `/student/learn/${courseId}`,
      });
    }
    res.json({ sent_count: students.length, message: 'Announcement sent to enrolled students' });
  } catch (err) {
    next(err);
  }
});

router.post('/questions/:questionId/answer', async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    const rows = await query('SELECT * FROM course_questions WHERE id = ? LIMIT 1', [questionId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Question not found' });
    const q = rows[0];
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, q.course_id);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    await query(
      'UPDATE course_questions SET answer = ?, answered_by = ?, answered_at = NOW() WHERE id = ?',
      [req.body.answer, req.user.id, questionId]
    );
    await createNotification({
      userId: q.student_id,
      title: 'Instructor Answered Your Question',
      message: `${req.user.full_name} replied: "${req.body.answer.slice(0, 100)}"`,
      type: 'question',
      linkUrl: `/student/learn/${q.course_id}`,
    });
    res.json({ message: 'Answer posted' });
  } catch (err) {
    next(err);
  }
});

// ===================== ASSIGNMENTS & GRADING =====================
router.get('/assignments', async (req, res, next) => {
  try {
    const assignments = await query(
      `SELECT a.*, c.title AS course_title,
              (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id = a.id) AS submission_count
       FROM assignments a
       JOIN courses c ON c.id = a.course_id
       WHERE a.teacher_id = ?
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    const submissions = await query(
      `SELECT s.*, a.title AS assignment_title, a.max_marks, c.title AS course_title,
              u.full_name AS student_name, u.email AS student_email, sp.student_code
       FROM assignment_submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN courses c ON c.id = a.course_id
       JOIN users u ON u.id = s.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       WHERE a.teacher_id = ?
       ORDER BY s.submitted_at DESC`,
      [req.user.id]
    );
    res.json({ assignments, submissions });
  } catch (err) {
    next(err);
  }
});

router.post('/assignments', requireTeacherPermission('can_upload_lessons'), async (req, res, next) => {
  try {
    const b = req.body;
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, Number(b.course_id));
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    const result = await query(
      `INSERT INTO assignments (course_id, module_id, teacher_id, title, instructions, reference_file_url, max_marks, due_date, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        Number(b.course_id),
        b.module_id ? Number(b.module_id) : null,
        req.user.id,
        b.title,
        b.instructions,
        b.reference_file_url || null,
        Number(b.max_marks || 100),
        b.due_date || null,
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Assignment created' });
  } catch (err) {
    next(err);
  }
});

router.put('/submissions/:submissionId/grade', requireTeacherPermission('can_review_assignments'), async (req, res, next) => {
  try {
    const submissionId = Number(req.params.submissionId);
    const rows = await query(
      `SELECT s.*, a.teacher_id, a.title AS assignment_title, u.email AS student_email
       FROM assignment_submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN users u ON u.id = s.student_id
       WHERE s.id = ? LIMIT 1`,
      [submissionId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Submission not found' });
    const sub = rows[0];
    if (sub.teacher_id !== req.user.id) return res.status(403).json({ error: 'Not your assignment' });

    const { marks, feedback, status } = req.body;
    await query(
      `UPDATE assignment_submissions
       SET marks = ?, feedback = ?, status = ?, graded_by = ?, graded_at = NOW()
       WHERE id = ?`,
      [marks !== undefined ? Number(marks) : null, feedback || null, status || 'graded', req.user.id, submissionId]
    );

    await createNotification({
      userId: sub.student_id,
      title: 'Assignment Feedback Posted',
      message: `Your submission for "${sub.assignment_title}" has been reviewed (${status || 'graded'}).`,
      type: 'assignment',
      linkUrl: '/student/assignments',
      emailTo: sub.student_email,
    });
    res.json({ message: 'Submission graded' });
  } catch (err) {
    next(err);
  }
});

// ===================== LIVE CLASSES =====================
router.get('/live-classes', async (req, res, next) => {
  try {
    const classes = await query(
      `SELECT lc.*, c.title AS course_title
       FROM live_classes lc
       JOIN courses c ON c.id = lc.course_id
       WHERE lc.teacher_id = ?
       ORDER BY lc.scheduled_at DESC`,
      [req.user.id]
    );
    res.json({ liveClasses: classes });
  } catch (err) {
    next(err);
  }
});

router.post('/live-classes', requireTeacherPermission('can_schedule_classes'), async (req, res, next) => {
  try {
    const b = req.body;
    const courseId = Number(b.course_id);
    const assigned = await ensureTeacherAssignedToCourse(req.user.id, courseId);
    if (!assigned) return res.status(403).json({ error: 'Not assigned to this course' });

    const result = await query(
      `INSERT INTO live_classes (course_id, teacher_id, title, description, meeting_provider, meeting_link, scheduled_at, duration_minutes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
      [
        courseId,
        req.user.id,
        b.title,
        b.description || null,
        b.meeting_provider || 'zoom',
        b.meeting_link,
        b.scheduled_at,
        Number(b.duration_minutes || 60),
      ]
    );

    const students = await query(
      `SELECT e.student_id, u.email FROM enrollments e JOIN users u ON u.id = e.student_id
       WHERE e.course_id = ? AND e.status = 'active'`,
      [courseId]
    );
    for (const s of students) {
      await createNotification({
        userId: s.student_id,
        title: 'Upcoming Live Class Scheduled',
        message: `"${b.title}" scheduled for ${new Date(b.scheduled_at).toLocaleString('en-IN')}.`,
        type: 'live_class',
        linkUrl: '/student/live-classes',
        emailTo: s.email,
      });
    }

    res.status(201).json({ id: result.insertId, message: 'Live class scheduled and students notified' });
  } catch (err) {
    next(err);
  }
});

router.patch('/live-classes/:id', requireTeacherPermission('can_schedule_classes'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status, recording_url } = req.body;
    await query(
      `UPDATE live_classes SET status = COALESCE(?, status), recording_url = COALESCE(?, recording_url)
       WHERE id = ? AND teacher_id = ?`,
      [status || null, recording_url !== undefined ? recording_url : null, id, req.user.id]
    );
    res.json({ message: 'Live class updated' });
  } catch (err) {
    next(err);
  }
});

// ===================== NOTIFICATIONS =====================
router.get('/notifications', async (req, res, next) => {
  try {
    const notifications = await query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40',
      [req.user.id]
    );
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [
      Number(req.params.id),
      req.user.id,
    ]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
