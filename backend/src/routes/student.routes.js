const express = require('express');
const { query, withTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { generateCertificateCode } = require('../utils/idGenerator');
const { createNotification } = require('../utils/notify');

const router = express.Router();

router.use(requireAuth, requireRole('student'));

// ===================== STUDENT DASHBOARD =====================
router.get('/dashboard', async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const [enrollments, upcomingClasses, certificates, notifications, recentSubmissions] = await Promise.all([
      query(
        `SELECT e.*, c.title, c.slug, c.thumbnail_url, c.duration_label, c.is_free,
                cc.name AS category_name,
                (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.is_published = 1) AS total_lessons,
                (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.enrollment_id = e.id AND lp.is_completed = 1) AS completed_lessons
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id
         JOIN course_categories cc ON cc.id = c.category_id
         WHERE e.student_id = ? AND e.status IN ('active', 'completed')
         ORDER BY e.updated_at DESC`,
        [studentId]
      ),
      query(
        `SELECT lc.*, c.title AS course_title, u.full_name AS teacher_name
         FROM live_classes lc
         JOIN enrollments e ON e.course_id = lc.course_id
         JOIN courses c ON c.id = lc.course_id
         JOIN users u ON u.id = lc.teacher_id
         WHERE e.student_id = ? AND e.status IN ('active', 'completed')
           AND lc.scheduled_at >= NOW() AND lc.status != 'cancelled'
         ORDER BY lc.scheduled_at ASC LIMIT 5`,
        [studentId]
      ),
      query('SELECT * FROM certificates WHERE student_id = ? AND is_revoked = 0 ORDER BY issued_at DESC', [studentId]),
      query('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [studentId]),
      query(
        `SELECT s.*, a.title AS assignment_title, a.max_marks, c.title AS course_title
         FROM assignment_submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN courses c ON c.id = a.course_id
         WHERE s.student_id = ?
         ORDER BY s.submitted_at DESC LIMIT 5`,
        [studentId]
      ),
    ]);

    res.json({
      profile: req.user,
      enrollments,
      upcomingClasses,
      certificates,
      notifications,
      recentSubmissions,
    });
  } catch (err) {
    next(err);
  }
});

// ===================== MY COURSES & LEARNING PLAYER =====================
router.get('/my-courses', async (req, res, next) => {
  try {
    const courses = await query(
      `SELECT e.*, c.title, c.slug, c.subtitle, c.thumbnail_url, c.duration_label, c.is_free, c.skill_level,
              cc.name AS category_name,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.is_published = 1) AS total_lessons,
              (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.enrollment_id = e.id AND lp.is_completed = 1) AS completed_lessons,
              (SELECT GROUP_CONCAT(u.full_name SEPARATOR ', ') FROM course_teachers ct JOIN users u ON u.id = ct.teacher_id WHERE ct.course_id = c.id) AS instructor_names
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       JOIN course_categories cc ON cc.id = c.category_id
       WHERE e.student_id = ? AND e.status IN ('active', 'completed')
       ORDER BY e.updated_at DESC`,
      [req.user.id]
    );
    res.json({ courses });
  } catch (err) {
    next(err);
  }
});

router.get('/learn/:courseId', async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const studentId = req.user.id;

    const enrollments = await query(
      `SELECT * FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('active', 'completed') LIMIT 1`,
      [studentId, courseId]
    );
    if (enrollments.length === 0) {
      return res.status(403).json({ error: 'Access denied. Please enroll in or purchase this course first.' });
    }
    const enrollment = enrollments[0];

    const [courses, modules, lessons, progressRows, assignments, questions, certificates] = await Promise.all([
      query('SELECT * FROM courses WHERE id = ? LIMIT 1', [courseId]),
      query('SELECT * FROM course_modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC', [courseId]),
      query('SELECT * FROM lessons WHERE course_id = ? AND is_published = 1 ORDER BY sort_order ASC, id ASC', [courseId]),
      query('SELECT * FROM lesson_progress WHERE enrollment_id = ?', [enrollment.id]),
      query('SELECT * FROM assignments WHERE course_id = ? AND is_published = 1 ORDER BY created_at DESC', [courseId]),
      query(
        `SELECT q.*, u.full_name AS student_name
         FROM course_questions q JOIN users u ON u.id = q.student_id
         WHERE q.course_id = ? ORDER BY q.created_at DESC LIMIT 30`,
        [courseId]
      ),
      query('SELECT * FROM certificates WHERE student_id = ? AND course_id = ? LIMIT 1', [studentId, courseId]),
    ]);

    const progressMap = Object.fromEntries(progressRows.map((p) => [p.lesson_id, p]));
    const enrichedLessons = lessons.map((l) => ({
      ...l,
      progress: progressMap[l.id] || { is_completed: 0, watched_seconds: 0, last_position_seconds: 0 },
    }));

    const structuredModules = modules.map((m) => ({
      ...m,
      lessons: enrichedLessons.filter((l) => l.module_id === m.id),
    }));

    res.json({
      course: courses[0],
      enrollment,
      modules: structuredModules,
      lessons: enrichedLessons,
      assignments,
      questions,
      certificate: certificates[0] || null,
    });
  } catch (err) {
    next(err);
  }
});

// Update playback resume position & lesson completion + auto-issue certificate on threshold
router.post('/learn/:courseId/lessons/:lessonId/progress', async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const lessonId = Number(req.params.lessonId);
    const studentId = req.user.id;
    const { is_completed, watched_seconds, last_position_seconds } = req.body;

    const result = await withTransaction(async (conn) => {
      const [enrRows] = await conn.query(
        `SELECT e.*, c.title AS course_title, c.completion_threshold_pct
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id
         WHERE e.student_id = ? AND e.course_id = ? AND e.status IN ('active', 'completed') LIMIT 1`,
        [studentId, courseId]
      );
      if (enrRows.length === 0) {
        const err = new Error('Not enrolled in this course');
        err.statusCode = 403;
        throw err;
      }
      const enrollment = enrRows[0];

      await conn.query(
        `INSERT INTO lesson_progress (enrollment_id, lesson_id, student_id, is_completed, watched_seconds, last_position_seconds, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           is_completed = GREATEST(lesson_progress.is_completed, VALUES(is_completed)),
           watched_seconds = GREATEST(lesson_progress.watched_seconds, VALUES(watched_seconds)),
           last_position_seconds = VALUES(last_position_seconds),
           completed_at = COALESCE(lesson_progress.completed_at, VALUES(completed_at))`,
        [
          enrollment.id,
          lessonId,
          studentId,
          is_completed ? 1 : 0,
          Number(watched_seconds || 0),
          Number(last_position_seconds || 0),
          is_completed ? new Date() : null,
        ]
      );

      const [[totRow]] = await conn.query(
        'SELECT COUNT(*) AS total FROM lessons WHERE course_id = ? AND is_published = 1',
        [courseId]
      );
      const [[compRow]] = await conn.query(
        'SELECT COUNT(*) AS completed FROM lesson_progress WHERE enrollment_id = ? AND is_completed = 1',
        [enrollment.id]
      );
      const total = totRow.total || 1;
      const pct = Math.min(100, Number(((compRow.completed / total) * 100).toFixed(2)));
      const completedCourse = pct >= (enrollment.completion_threshold_pct || 100);

      await conn.query(
        `UPDATE enrollments SET progress_pct = ?, status = ?, completed_at = COALESCE(completed_at, ?) WHERE id = ?`,
        [pct, completedCourse ? 'completed' : 'active', completedCourse ? new Date() : null, enrollment.id]
      );

      let issuedCertificate = null;
      if (completedCourse) {
        const [existingCert] = await conn.query(
          'SELECT * FROM certificates WHERE student_id = ? AND course_id = ? LIMIT 1',
          [studentId, courseId]
        );
        if (existingCert.length === 0) {
          const [tRows] = await conn.query(
            'SELECT u.id, u.full_name FROM course_teachers ct JOIN users u ON u.id = ct.teacher_id WHERE ct.course_id = ? LIMIT 1',
            [courseId]
          );
          const teacherName = tRows.length > 0 ? tRows[0].full_name : 'Aarav Mehta';
          const teacherId = tRows.length > 0 ? tRows[0].id : null;
          const certCode = generateCertificateCode();
          await conn.query(
            `INSERT INTO certificates (certificate_code, student_id, course_id, teacher_id, student_name, course_name, teacher_name)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [certCode, studentId, courseId, teacherId, req.user.full_name, enrollment.course_title, teacherName]
          );
          issuedCertificate = { certificate_code: certCode, course_name: enrollment.course_title };
        }
      }

      return { progress_pct: pct, completed_course: completedCourse, issuedCertificate };
    });

    if (result.issuedCertificate) {
      await createNotification({
        userId: studentId,
        title: 'Course Completed — Certificate Issued!',
        message: `Congratulations! Your certificate (${result.issuedCertificate.certificate_code}) for "${result.issuedCertificate.course_name}" is now available.`,
        type: 'certificate',
        linkUrl: '/student/certificates',
        emailTo: req.user.email,
      });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Ask instructor a question
router.post('/learn/:courseId/questions', async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const { lesson_id, question } = req.body;
    const enr = await query(
      `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('active', 'completed') LIMIT 1`,
      [req.user.id, courseId]
    );
    if (enr.length === 0) return res.status(403).json({ error: 'Not enrolled' });

    const resIns = await query(
      'INSERT INTO course_questions (course_id, lesson_id, student_id, question) VALUES (?, ?, ?, ?)',
      [courseId, lesson_id || null, req.user.id, question]
    );

    const teachers = await query('SELECT teacher_id FROM course_teachers WHERE course_id = ?', [courseId]);
    for (const t of teachers) {
      await createNotification({
        userId: t.teacher_id,
        title: 'New Student Question',
        message: `${req.user.full_name} asked: "${String(question).slice(0, 100)}"`,
        type: 'question',
        linkUrl: `/teacher/courses/${courseId}`,
      });
    }
    res.status(201).json({ id: resIns.insertId, message: 'Question submitted to instructor' });
  } catch (err) {
    next(err);
  }
});

// Course review by enrolled student
router.post('/courses/:courseId/review', async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const { rating, comment } = req.body;
    const enr = await query(
      `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('active', 'completed') LIMIT 1`,
      [req.user.id, courseId]
    );
    if (enr.length === 0) return res.status(403).json({ error: 'Enroll in this course to leave a review' });

    await query(
      `INSERT INTO reviews (course_id, student_id, rating, comment, is_approved)
       VALUES (?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [courseId, req.user.id, Number(rating), comment || null]
    );
    res.json({ message: 'Review saved' });
  } catch (err) {
    next(err);
  }
});

// ===================== ASSIGNMENTS =====================
router.get('/assignments', async (req, res, next) => {
  try {
    const assignments = await query(
      `SELECT a.*, c.title AS course_title,
              s.id AS submission_id, s.submission_text, s.video_url, s.attachment_url,
              s.status AS submission_status, s.marks, s.feedback, s.submitted_at, s.graded_at
       FROM assignments a
       JOIN enrollments e ON e.course_id = a.course_id
       JOIN courses c ON c.id = a.course_id
       LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
       WHERE e.student_id = ? AND e.status IN ('active', 'completed') AND a.is_published = 1
       ORDER BY a.created_at DESC`,
      [req.user.id, req.user.id]
    );
    res.json({ assignments });
  } catch (err) {
    next(err);
  }
});

router.post('/assignments/:assignmentId/submit', async (req, res, next) => {
  try {
    const assignmentId = Number(req.params.assignmentId);
    const rows = await query('SELECT * FROM assignments WHERE id = ? LIMIT 1', [assignmentId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Assignment not found' });
    const assignment = rows[0];

    const enr = await query(
      `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('active', 'completed') LIMIT 1`,
      [req.user.id, assignment.course_id]
    );
    if (enr.length === 0) return res.status(403).json({ error: 'Not enrolled in this course' });

    const { submission_text, video_url, attachment_url } = req.body;
    await query(
      `INSERT INTO assignment_submissions (assignment_id, student_id, submission_text, video_url, attachment_url, status, submitted_at)
       VALUES (?, ?, ?, ?, ?, 'submitted', NOW())
       ON DUPLICATE KEY UPDATE
         submission_text = VALUES(submission_text),
         video_url = VALUES(video_url),
         attachment_url = VALUES(attachment_url),
         status = 'submitted',
         submitted_at = NOW()`,
      [assignmentId, req.user.id, submission_text || null, video_url || null, attachment_url || null]
    );

    await createNotification({
      userId: assignment.teacher_id,
      title: 'New Assignment Submission',
      message: `${req.user.full_name} submitted "${assignment.title}".`,
      type: 'assignment',
      linkUrl: '/teacher/assignments',
    });

    res.json({ message: 'Assignment submitted successfully' });
  } catch (err) {
    next(err);
  }
});

// ===================== LIVE CLASSES, CERTIFICATES, PAYMENTS, PROFILE, NOTIFICATIONS =====================
router.get('/live-classes', async (req, res, next) => {
  try {
    const classes = await query(
      `SELECT lc.*, c.title AS course_title, u.full_name AS teacher_name
       FROM live_classes lc
       JOIN enrollments e ON e.course_id = lc.course_id
       JOIN courses c ON c.id = lc.course_id
       JOIN users u ON u.id = lc.teacher_id
       WHERE e.student_id = ? AND e.status IN ('active', 'completed')
       ORDER BY lc.scheduled_at DESC`,
      [req.user.id]
    );
    res.json({ liveClasses: classes });
  } catch (err) {
    next(err);
  }
});

router.get('/certificates', async (req, res, next) => {
  try {
    const certificates = await query(
      'SELECT * FROM certificates WHERE student_id = ? AND is_revoked = 0 ORDER BY issued_at DESC',
      [req.user.id]
    );
    res.json({ certificates });
  } catch (err) {
    next(err);
  }
});

router.get('/payments', async (req, res, next) => {
  try {
    const payments = await query(
      `SELECT p.*, c.title AS course_title, c.slug AS course_slug
       FROM payments p
       JOIN courses c ON c.id = p.course_id
       WHERE p.student_id = ?
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', async (req, res, next) => {
  try {
    const { full_name, phone, avatar_url, bio, skill_level, city, country } = req.body;
    await query(
      `UPDATE users SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone), avatar_url = COALESCE(?, avatar_url) WHERE id = ?`,
      [full_name || null, phone !== undefined ? phone : null, avatar_url !== undefined ? avatar_url : null, req.user.id]
    );
    await query(
      `UPDATE student_profiles SET bio = COALESCE(?, bio), skill_level = COALESCE(?, skill_level), city = COALESCE(?, city), country = COALESCE(?, country) WHERE user_id = ?`,
      [bio !== undefined ? bio : null, skill_level || null, city !== undefined ? city : null, country !== undefined ? country : null, req.user.id]
    );
    res.json({ message: 'Profile updated' });
  } catch (err) {
    next(err);
  }
});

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
