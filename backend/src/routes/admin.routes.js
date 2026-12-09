const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const {
  generateTeacherCode,
  generateTemporaryPassword,
  generateCertificateCode,
  generateReceiptNumber,
} = require('../utils/idGenerator');
const { logAudit } = require('../utils/audit');
const { createNotification } = require('../utils/notify');
const { toCsv, slugify } = require('../utils/csvExport');
const { razorpayClient, isRazorpayConfigured } = require('../config/razorpay');

const router = express.Router();

// Every route in this file requires Super Admin role
router.use(requireAuth, requireRole('super_admin'));

// ===================== DASHBOARD OVERVIEW =====================
router.get('/overview', async (_req, res, next) => {
  try {
    const [
      [metrics],
      recentRegistrations,
      recentPurchases,
      recentInquiries,
    ] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'student') AS total_students,
          (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id JOIN teacher_profiles tp ON tp.user_id = u.id WHERE r.name = 'teacher' AND tp.is_archived = 0) AS total_teachers,
          (SELECT COUNT(*) FROM courses) AS total_courses,
          (SELECT COUNT(*) FROM lessons) AS total_lessons,
          (SELECT COUNT(*) FROM portfolios) AS total_portfolios,
          (SELECT COUNT(*) FROM enrollments WHERE status IN ('active', 'completed')) AS total_enrollments,
          (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'paid') AS total_revenue,
          (SELECT COUNT(*) FROM payments WHERE status = 'created') AS pending_payments,
          (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'created') AS pending_payment_amount
      `),
      query(`
        SELECT u.id, u.full_name, u.email, u.status, u.created_at, sp.student_code
        FROM users u
        JOIN roles r ON r.id = u.role_id
        LEFT JOIN student_profiles sp ON sp.user_id = u.id
        WHERE r.name = 'student'
        ORDER BY u.created_at DESC LIMIT 6
      `),
      query(`
        SELECT p.id, p.receipt_number, p.amount, p.currency, p.status, p.paid_at, p.created_at,
               u.full_name AS student_name, c.title AS course_title
        FROM payments p
        JOIN users u ON u.id = p.student_id
        JOIN courses c ON c.id = p.course_id
        ORDER BY p.created_at DESC LIMIT 6
      `),
      query('SELECT id, name, email, service_required, budget, status, created_at FROM inquiries ORDER BY created_at DESC LIMIT 6'),
    ]);

    res.json({
      metrics,
      recentRegistrations,
      recentPurchases,
      recentInquiries,
    });
  } catch (err) {
    next(err);
  }
});

// ===================== TEACHER ID MANAGEMENT =====================
router.get('/teachers/next-code', async (_req, res, next) => {
  try {
    const code = await withTransaction((conn) => generateTeacherCode(conn));
    res.json({ next_code: code });
  } catch (err) {
    next(err);
  }
});

router.get('/teachers/export/csv', async (_req, res, next) => {
  try {
    const rows = await query(`
      SELECT tp.teacher_code, u.full_name, u.email, u.username, u.phone, u.status,
             tp.subjects, tp.experience_years, tp.is_archived, u.last_login_at, u.created_at
      FROM users u
      JOIN roles r ON r.id = u.role_id
      JOIN teacher_profiles tp ON tp.user_id = u.id
      WHERE r.name = 'teacher'
      ORDER BY u.created_at DESC
    `);
    const csv = toCsv(
      [
        { key: 'teacher_code', label: 'Teacher ID' },
        { key: 'full_name', label: 'Full Name' },
        { key: 'email', label: 'Email' },
        { key: 'username', label: 'Username' },
        { key: 'phone', label: 'Mobile' },
        { key: 'subjects', label: 'Subjects' },
        { key: 'experience_years', label: 'Experience (Yrs)' },
        { key: 'status', label: 'Status' },
        { key: 'is_archived', label: 'Archived' },
        { key: 'last_login_at', label: 'Last Login' },
        { key: 'created_at', label: 'Created At' },
      ],
      rows
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="teachers-export.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/teachers', async (req, res, next) => {
  try {
    const { search, status, archived } = req.query;
    const where = ["r.name = 'teacher'"];
    const params = [];

    if (archived === '1' || archived === 'true') {
      where.push('tp.is_archived = 1');
    } else if (archived !== 'all') {
      where.push('tp.is_archived = 0');
    }
    if (status && status !== 'all') {
      where.push('u.status = ?');
      params.push(status);
    }
    if (search) {
      where.push('(u.full_name LIKE ? OR u.email LIKE ? OR tp.teacher_code LIKE ? OR tp.subjects LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    const teachers = await query(
      `SELECT u.id, u.full_name, u.email, u.username, u.phone, u.avatar_url, u.status,
              u.must_change_password, u.last_login_at, u.created_at,
              tp.teacher_code, tp.headline, tp.bio, tp.subjects, tp.experience_years,
              tp.portfolio_url, tp.is_featured, tp.is_archived,
              tperm.can_upload_lessons, tperm.can_edit_courses, tperm.can_delete_lessons,
              tperm.can_publish_lessons, tperm.can_view_students, tperm.can_review_assignments,
              tperm.can_schedule_classes, tperm.can_manage_portfolio,
              (SELECT COUNT(*) FROM course_teachers ct WHERE ct.teacher_id = u.id) AS course_count,
              (SELECT COUNT(DISTINCT e.student_id)
               FROM enrollments e
               JOIN course_teachers ct ON ct.course_id = e.course_id
               WHERE ct.teacher_id = u.id) AS student_count
       FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN teacher_profiles tp ON tp.user_id = u.id
       LEFT JOIN teacher_permissions tperm ON tperm.teacher_id = u.id
       WHERE ${where.join(' AND ')}
       ORDER BY u.created_at DESC`,
      params
    );

    res.json({ teachers });
  } catch (err) {
    next(err);
  }
});

const createTeacherSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  username: z.string().trim().min(3).max(100).optional().or(z.literal('')),
  teacher_code: z.string().trim().max(50).optional().or(z.literal('')),
  temporary_password: z.string().min(8).max(100).optional().or(z.literal('')),
  avatar_url: z.string().trim().max(500).optional().or(z.literal('')),
  headline: z.string().trim().max(200).optional().or(z.literal('')),
  bio: z.string().trim().max(4000).optional().or(z.literal('')),
  subjects: z.string().trim().max(1000).optional().or(z.literal('')),
  experience_years: z.coerce.number().int().min(0).max(60).optional(),
  portfolio_url: z.string().trim().max(500).optional().or(z.literal('')),
  is_featured: z.boolean().optional(),
  course_ids: z.array(z.coerce.number().int().positive()).optional(),
  permissions: z
    .object({
      can_upload_lessons: z.boolean().optional(),
      can_edit_courses: z.boolean().optional(),
      can_delete_lessons: z.boolean().optional(),
      can_publish_lessons: z.boolean().optional(),
      can_view_students: z.boolean().optional(),
      can_review_assignments: z.boolean().optional(),
      can_schedule_classes: z.boolean().optional(),
      can_manage_portfolio: z.boolean().optional(),
    })
    .optional(),
});

router.post('/teachers', validate(createTeacherSchema), async (req, res, next) => {
  try {
    const b = req.body;
    const email = b.email.toLowerCase();
    const rawTempPassword = b.temporary_password || generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(rawTempPassword, 12);

    const created = await withTransaction(async (conn) => {
      const [dupEmail] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
      if (dupEmail.length > 0) {
        const err = new Error('Email is already registered');
        err.statusCode = 409;
        throw err;
      }

      const username = b.username ? b.username.toLowerCase() : null;
      if (username) {
        const [dupUser] = await conn.query('SELECT id FROM users WHERE username = ? LIMIT 1', [username]);
        if (dupUser.length > 0) {
          const err = new Error('Username is already taken');
          err.statusCode = 409;
          throw err;
        }
      }

      const teacherCode = b.teacher_code ? b.teacher_code.toUpperCase() : await generateTeacherCode(conn);
      const [dupCode] = await conn.query('SELECT id FROM teacher_profiles WHERE teacher_code = ? LIMIT 1', [teacherCode]);
      if (dupCode.length > 0) {
        const err = new Error(`Teacher ID ${teacherCode} is already in use`);
        err.statusCode = 409;
        throw err;
      }

      const [[teacherRole]] = await conn.query('SELECT id FROM roles WHERE name = ? LIMIT 1', ['teacher']);
      const [uRes] = await conn.query(
        `INSERT INTO users (role_id, full_name, email, username, phone, password_hash, avatar_url, status, must_change_password)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 1)`,
        [teacherRole.id, b.full_name, email, username, b.phone || null, passwordHash, b.avatar_url || null]
      );
      const teacherId = uRes.insertId;

      await conn.query(
        `INSERT INTO teacher_profiles (user_id, teacher_code, headline, bio, subjects, experience_years, portfolio_url, is_featured, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          teacherId,
          teacherCode,
          b.headline || null,
          b.bio || null,
          b.subjects || null,
          b.experience_years || 0,
          b.portfolio_url || null,
          b.is_featured !== false ? 1 : 0,
          req.user.id,
        ]
      );

      const p = b.permissions || {};
      await conn.query(
        `INSERT INTO teacher_permissions
         (teacher_id, can_upload_lessons, can_edit_courses, can_delete_lessons, can_publish_lessons, can_view_students, can_review_assignments, can_schedule_classes, can_manage_portfolio, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          teacherId,
          p.can_upload_lessons !== false ? 1 : 0,
          p.can_edit_courses ? 1 : 0,
          p.can_delete_lessons ? 1 : 0,
          p.can_publish_lessons ? 1 : 0,
          p.can_view_students !== false ? 1 : 0,
          p.can_review_assignments !== false ? 1 : 0,
          p.can_schedule_classes !== false ? 1 : 0,
          p.can_manage_portfolio ? 1 : 0,
          req.user.id,
        ]
      );

      if (b.course_ids && b.course_ids.length > 0) {
        for (let i = 0; i < b.course_ids.length; i++) {
          await conn.query(
            `INSERT IGNORE INTO course_teachers (course_id, teacher_id, is_primary, assigned_by)
             VALUES (?, ?, ?, ?)`,
            [b.course_ids[i], teacherId, i === 0 ? 1 : 0, req.user.id]
          );
        }
      }

      return { teacherId, teacherCode };
    });

    await logAudit({
      userId: req.user.id,
      action: 'TEACHER_CREATED',
      entityType: 'teacher',
      entityId: created.teacherId,
      details: { teacher_code: created.teacherCode, email },
      req,
    });

    await createNotification({
      userId: created.teacherId,
      title: 'Welcome to Creative Editor Academy Faculty',
      message: `Your Teacher ID is ${created.teacherCode}. Please update your temporary password after first login.`,
      type: 'account',
      linkUrl: '/teacher/profile',
      emailTo: email,
    });

    res.status(201).json({
      id: created.teacherId,
      teacher_code: created.teacherCode,
      temporary_password: rawTempPassword,
      message: 'Teacher account created successfully',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/teachers/:id', async (req, res, next) => {
  try {
    const teacherId = Number(req.params.id);
    const rows = await query(
      `SELECT u.id, u.full_name, u.email, u.username, u.phone, u.avatar_url, u.status,
              u.must_change_password, u.last_login_at, u.created_at,
              tp.teacher_code, tp.headline, tp.bio, tp.subjects, tp.experience_years,
              tp.portfolio_url, tp.is_featured, tp.is_archived
       FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN teacher_profiles tp ON tp.user_id = u.id
       WHERE u.id = ? AND r.name = 'teacher' LIMIT 1`,
      [teacherId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Teacher not found' });

    const [permissions, assignedCourses, students, activityLogs] = await Promise.all([
      query('SELECT * FROM teacher_permissions WHERE teacher_id = ? LIMIT 1', [teacherId]),
      query(
        `SELECT c.id, c.title, c.slug, c.price, c.is_free, c.is_published,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
                (SELECT ROUND(AVG(e.progress_pct), 1) FROM enrollments e WHERE e.course_id = c.id) AS avg_progress,
                (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count
         FROM course_teachers ct
         JOIN courses c ON c.id = ct.course_id
         WHERE ct.teacher_id = ?`,
        [teacherId]
      ),
      query(
        `SELECT DISTINCT u.id, u.full_name, u.email, sp.student_code, c.title AS course_title, e.progress_pct, e.status AS enrollment_status
         FROM enrollments e
         JOIN course_teachers ct ON ct.course_id = e.course_id
         JOIN courses c ON c.id = e.course_id
         JOIN users u ON u.id = e.student_id
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
         WHERE ct.teacher_id = ?
         ORDER BY e.enrolled_at DESC`,
        [teacherId]
      ),
      query(
        `SELECT * FROM audit_logs WHERE user_id = ? OR (entity_type = 'teacher' AND entity_id = ?)
         ORDER BY created_at DESC LIMIT 30`,
        [teacherId, String(teacherId)]
      ),
    ]);

    res.json({
      teacher: rows[0],
      permissions: permissions[0] || {},
      assignedCourses,
      students,
      activityLogs,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/teachers/:id', async (req, res, next) => {
  try {
    const teacherId = Number(req.params.id);
    const b = req.body;

    await withTransaction(async (conn) => {
      const [existing] = await conn.query(
        `SELECT u.*, tp.teacher_code FROM users u
         JOIN teacher_profiles tp ON tp.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [teacherId]
      );
      if (existing.length === 0) {
        const err = new Error('Teacher not found');
        err.statusCode = 404;
        throw err;
      }

      if (b.teacher_code) {
        const code = b.teacher_code.trim().toUpperCase();
        const [dup] = await conn.query(
          'SELECT user_id FROM teacher_profiles WHERE teacher_code = ? AND user_id != ? LIMIT 1',
          [code, teacherId]
        );
        if (dup.length > 0) {
          const err = new Error(`Teacher ID ${code} is already assigned to another teacher`);
          err.statusCode = 409;
          throw err;
        }
      }

      const cur = existing[0];
      await conn.query(
        `UPDATE users SET full_name = ?, email = ?, username = ?, phone = ?, avatar_url = ?, status = ?
         WHERE id = ?`,
        [
          b.full_name ?? cur.full_name,
          b.email ? b.email.toLowerCase() : cur.email,
          b.username !== undefined ? (b.username ? b.username.toLowerCase() : null) : cur.username,
          b.phone !== undefined ? (b.phone || null) : cur.phone,
          b.avatar_url !== undefined ? (b.avatar_url || null) : cur.avatar_url,
          b.status ?? cur.status,
          teacherId,
        ]
      );

      await conn.query(
        `UPDATE teacher_profiles
         SET teacher_code = COALESCE(?, teacher_code),
             headline = COALESCE(?, headline),
             bio = COALESCE(?, bio),
             subjects = COALESCE(?, subjects),
             experience_years = COALESCE(?, experience_years),
             portfolio_url = COALESCE(?, portfolio_url),
             is_featured = COALESCE(?, is_featured),
             is_archived = COALESCE(?, is_archived)
         WHERE user_id = ?`,
        [
          b.teacher_code ? b.teacher_code.trim().toUpperCase() : null,
          b.headline !== undefined ? b.headline : null,
          b.bio !== undefined ? b.bio : null,
          b.subjects !== undefined ? b.subjects : null,
          b.experience_years !== undefined ? Number(b.experience_years) : null,
          b.portfolio_url !== undefined ? b.portfolio_url : null,
          b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : null,
          b.is_archived !== undefined ? (b.is_archived ? 1 : 0) : null,
          teacherId,
        ]
      );

      if (Array.isArray(b.course_ids)) {
        await conn.query('DELETE FROM course_teachers WHERE teacher_id = ?', [teacherId]);
        for (let i = 0; i < b.course_ids.length; i++) {
          await conn.query(
            'INSERT IGNORE INTO course_teachers (course_id, teacher_id, is_primary, assigned_by) VALUES (?, ?, ?, ?)',
            [b.course_ids[i], teacherId, i === 0 ? 1 : 0, req.user.id]
          );
        }
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'TEACHER_UPDATED',
      entityType: 'teacher',
      entityId: teacherId,
      req,
    });
    res.json({ message: 'Teacher updated successfully' });
  } catch (err) {
    next(err);
  }
});

router.put('/teachers/:id/permissions', async (req, res, next) => {
  try {
    const teacherId = Number(req.params.id);
    const p = req.body;
    await query(
      `UPDATE teacher_permissions SET
         can_upload_lessons = ?,
         can_edit_courses = ?,
         can_delete_lessons = ?,
         can_publish_lessons = ?,
         can_view_students = ?,
         can_review_assignments = ?,
         can_schedule_classes = ?,
         can_manage_portfolio = ?,
         updated_by = ?
       WHERE teacher_id = ?`,
      [
        p.can_upload_lessons ? 1 : 0,
        p.can_edit_courses ? 1 : 0,
        p.can_delete_lessons ? 1 : 0,
        p.can_publish_lessons ? 1 : 0,
        p.can_view_students ? 1 : 0,
        p.can_review_assignments ? 1 : 0,
        p.can_schedule_classes ? 1 : 0,
        p.can_manage_portfolio ? 1 : 0,
        req.user.id,
        teacherId,
      ]
    );
    await logAudit({
      userId: req.user.id,
      action: 'TEACHER_PERMISSIONS_UPDATED',
      entityType: 'teacher',
      entityId: teacherId,
      details: p,
      req,
    });
    res.json({ message: 'Teacher permissions updated' });
  } catch (err) {
    next(err);
  }
});

router.post('/teachers/:id/reset-password', async (req, res, next) => {
  try {
    const teacherId = Number(req.params.id);
    const tempPassword = req.body.new_password || generateTemporaryPassword();
    const hash = await bcrypt.hash(tempPassword, 12);

    const result = await query(
      'UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?',
      [hash, teacherId]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Teacher not found' });

    await logAudit({
      userId: req.user.id,
      action: 'TEACHER_PASSWORD_RESET',
      entityType: 'teacher',
      entityId: teacherId,
      req,
    });
    res.json({ temporary_password: tempPassword, message: 'Teacher password reset successfully' });
  } catch (err) {
    next(err);
  }
});

router.delete('/teachers/:id', async (req, res, next) => {
  try {
    const teacherId = Number(req.params.id);
    const permanent = req.query.permanent === 'true';

    if (permanent) {
      await query('DELETE FROM users WHERE id = ?', [teacherId]);
    } else {
      await query("UPDATE users SET status = 'inactive' WHERE id = ?", [teacherId]);
      await query('UPDATE teacher_profiles SET is_archived = 1 WHERE user_id = ?', [teacherId]);
    }

    await logAudit({
      userId: req.user.id,
      action: permanent ? 'TEACHER_DELETED' : 'TEACHER_ARCHIVED',
      entityType: 'teacher',
      entityId: teacherId,
      req,
    });
    res.json({ message: permanent ? 'Teacher permanently deleted' : 'Teacher archived' });
  } catch (err) {
    next(err);
  }
});

// ===================== STUDENT MANAGEMENT =====================
router.get('/students/export/csv', async (_req, res, next) => {
  try {
    const rows = await query(`
      SELECT sp.student_code, u.full_name, u.email, u.phone, u.status, sp.skill_level, sp.city,
             (SELECT COUNT(*) FROM enrollments e WHERE e.student_id = u.id) AS enrolled_courses,
             u.created_at
      FROM users u
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      WHERE r.name = 'student'
      ORDER BY u.created_at DESC
    `);
    const csv = toCsv(
      [
        { key: 'student_code', label: 'Student ID' },
        { key: 'full_name', label: 'Full Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'skill_level', label: 'Skill Level' },
        { key: 'city', label: 'City' },
        { key: 'enrolled_courses', label: 'Enrolled Courses' },
        { key: 'status', label: 'Status' },
        { key: 'created_at', label: 'Joined At' },
      ],
      rows
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="students-export.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/students', async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const where = ["r.name = 'student'"];
    const params = [];
    if (status && status !== 'all') {
      where.push('u.status = ?');
      params.push(status);
    }
    if (search) {
      where.push('(u.full_name LIKE ? OR u.email LIKE ? OR sp.student_code LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const students = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.avatar_url, u.status, u.last_login_at, u.created_at,
              sp.student_code, sp.skill_level, sp.city, sp.country,
              (SELECT COUNT(*) FROM enrollments e WHERE e.student_id = u.id) AS enrollments_count,
              (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.student_id = u.id AND p.status = 'paid') AS total_spent
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       WHERE ${where.join(' AND ')}
       ORDER BY u.created_at DESC`,
      params
    );
    res.json({ students });
  } catch (err) {
    next(err);
  }
});

router.get('/students/:id', async (req, res, next) => {
  try {
    const studentId = Number(req.params.id);
    const rows = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.avatar_url, u.status, u.last_login_at, u.created_at,
              sp.student_code, sp.bio, sp.skill_level, sp.city, sp.country
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       WHERE u.id = ? AND r.name = 'student' LIMIT 1`,
      [studentId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Student not found' });

    const [enrollments, payments, certificates] = await Promise.all([
      query(
        `SELECT e.*, c.title AS course_title, c.slug AS course_slug
         FROM enrollments e JOIN courses c ON c.id = e.course_id
         WHERE e.student_id = ? ORDER BY e.enrolled_at DESC`,
        [studentId]
      ),
      query(
        `SELECT p.*, c.title AS course_title
         FROM payments p JOIN courses c ON c.id = p.course_id
         WHERE p.student_id = ? ORDER BY p.created_at DESC`,
        [studentId]
      ),
      query('SELECT * FROM certificates WHERE student_id = ? ORDER BY issued_at DESC', [studentId]),
    ]);

    res.json({ student: rows[0], enrollments, payments, certificates });
  } catch (err) {
    next(err);
  }
});

router.patch('/students/:id/status', async (req, res, next) => {
  try {
    const studentId = Number(req.params.id);
    const { status } = req.body;
    if (!['active', 'inactive', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    await query('UPDATE users SET status = ? WHERE id = ?', [status, studentId]);
    await logAudit({ userId: req.user.id, action: 'STUDENT_STATUS_UPDATED', entityType: 'student', entityId: studentId, details: { status }, req });
    res.json({ message: 'Student status updated' });
  } catch (err) {
    next(err);
  }
});

router.post('/students/:id/reset-password', async (req, res, next) => {
  try {
    const studentId = Number(req.params.id);
    const tempPassword = req.body.new_password || generateTemporaryPassword();
    const hash = await bcrypt.hash(tempPassword, 12);
    await query('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?', [hash, studentId]);
    await logAudit({ userId: req.user.id, action: 'STUDENT_PASSWORD_RESET', entityType: 'student', entityId: studentId, req });
    res.json({ temporary_password: tempPassword, message: 'Student password reset' });
  } catch (err) {
    next(err);
  }
});

// ===================== COURSE MANAGEMENT =====================
router.get('/courses', async (_req, res, next) => {
  try {
    const courses = await query(`
      SELECT c.*, cc.name AS category_name,
             (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
             (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
             (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.course_id = c.id AND p.status = 'paid') AS revenue,
             (SELECT GROUP_CONCAT(u.full_name SEPARATOR ', ')
              FROM course_teachers ct JOIN users u ON u.id = ct.teacher_id
              WHERE ct.course_id = c.id) AS teacher_names
      FROM courses c
      JOIN course_categories cc ON cc.id = c.category_id
      ORDER BY c.created_at DESC
    `);
    res.json({ courses });
  } catch (err) {
    next(err);
  }
});

const courseSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(2).max(200),
  subtitle: z.string().trim().max(300).optional().or(z.literal('')),
  description: z.string().trim().optional().or(z.literal('')),
  thumbnail_url: z.string().trim().max(500).optional().or(z.literal('')),
  preview_video_url: z.string().trim().max(500).optional().or(z.literal('')),
  price: z.coerce.number().min(0),
  discount_price: z.coerce.number().min(0).nullable().optional(),
  is_free: z.boolean().optional(),
  skill_level: z.enum(['beginner', 'intermediate', 'advanced', 'all_levels']).optional(),
  language: z.string().trim().max(60).optional(),
  duration_label: z.string().trim().max(60).optional().or(z.literal('')),
  completion_threshold_pct: z.coerce.number().int().min(10).max(100).optional(),
  is_featured: z.boolean().optional(),
  is_published: z.boolean().optional(),
  teacher_ids: z.array(z.coerce.number().int().positive()).optional(),
});

router.post('/courses', validate(courseSchema), async (req, res, next) => {
  try {
    const b = req.body;
    const slug = `${slugify(b.title)}-${Date.now().toString(36)}`;
    const courseId = await withTransaction(async (conn) => {
      const [resIns] = await conn.query(
        `INSERT INTO courses
         (category_id, title, slug, subtitle, description, thumbnail_url, preview_video_url, price, discount_price, is_free, skill_level, language, duration_label, completion_threshold_pct, is_featured, is_published, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.category_id,
          b.title,
          slug,
          b.subtitle || null,
          b.description || null,
          b.thumbnail_url || null,
          b.preview_video_url || null,
          b.is_free ? 0 : b.price,
          b.is_free ? null : b.discount_price ?? null,
          b.is_free ? 1 : 0,
          b.skill_level || 'all_levels',
          b.language || 'English / Hindi',
          b.duration_label || null,
          b.completion_threshold_pct || 100,
          b.is_featured ? 1 : 0,
          b.is_published ? 1 : 0,
          req.user.id,
        ]
      );
      const cid = resIns.insertId;
      if (b.teacher_ids && b.teacher_ids.length > 0) {
        for (let i = 0; i < b.teacher_ids.length; i++) {
          await conn.query(
            'INSERT IGNORE INTO course_teachers (course_id, teacher_id, is_primary, assigned_by) VALUES (?, ?, ?, ?)',
            [cid, b.teacher_ids[i], i === 0 ? 1 : 0, req.user.id]
          );
        }
      }
      return cid;
    });

    await logAudit({ userId: req.user.id, action: 'COURSE_CREATED', entityType: 'course', entityId: courseId, req });
    res.status(201).json({ id: courseId, slug, message: 'Course created' });
  } catch (err) {
    next(err);
  }
});

router.get('/courses/:id/curriculum', async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const [courses, modules, lessons, assignedTeachers] = await Promise.all([
      query('SELECT * FROM courses WHERE id = ? LIMIT 1', [courseId]),
      query('SELECT * FROM course_modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC', [courseId]),
      query('SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC', [courseId]),
      query('SELECT teacher_id FROM course_teachers WHERE course_id = ?', [courseId]),
    ]);
    if (courses.length === 0) return res.status(404).json({ error: 'Course not found' });
    res.json({
      course: courses[0],
      modules,
      lessons,
      teacher_ids: assignedTeachers.map((t) => t.teacher_id),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/courses/:id', validate(courseSchema.partial()), async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const b = req.body;
    await withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM courses WHERE id = ? LIMIT 1', [courseId]);
      if (rows.length === 0) {
        const err = new Error('Course not found');
        err.statusCode = 404;
        throw err;
      }
      const cur = rows[0];
      const isFree = b.is_free !== undefined ? b.is_free : Boolean(cur.is_free);
      await conn.query(
        `UPDATE courses SET
           category_id = ?, title = ?, subtitle = ?, description = ?, thumbnail_url = ?, preview_video_url = ?,
           price = ?, discount_price = ?, is_free = ?, skill_level = ?, language = ?, duration_label = ?,
           completion_threshold_pct = ?, is_featured = ?, is_published = ?
         WHERE id = ?`,
        [
          b.category_id ?? cur.category_id,
          b.title ?? cur.title,
          b.subtitle !== undefined ? b.subtitle : cur.subtitle,
          b.description !== undefined ? b.description : cur.description,
          b.thumbnail_url !== undefined ? b.thumbnail_url : cur.thumbnail_url,
          b.preview_video_url !== undefined ? b.preview_video_url : cur.preview_video_url,
          isFree ? 0 : (b.price ?? cur.price),
          isFree ? null : (b.discount_price !== undefined ? b.discount_price : cur.discount_price),
          isFree ? 1 : 0,
          b.skill_level ?? cur.skill_level,
          b.language ?? cur.language,
          b.duration_label !== undefined ? b.duration_label : cur.duration_label,
          b.completion_threshold_pct ?? cur.completion_threshold_pct,
          b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : cur.is_featured,
          b.is_published !== undefined ? (b.is_published ? 1 : 0) : cur.is_published,
          courseId,
        ]
      );

      if (Array.isArray(b.teacher_ids)) {
        await conn.query('DELETE FROM course_teachers WHERE course_id = ?', [courseId]);
        for (let i = 0; i < b.teacher_ids.length; i++) {
          await conn.query(
            'INSERT IGNORE INTO course_teachers (course_id, teacher_id, is_primary, assigned_by) VALUES (?, ?, ?, ?)',
            [courseId, b.teacher_ids[i], i === 0 ? 1 : 0, req.user.id]
          );
        }
      }
    });
    await logAudit({ userId: req.user.id, action: 'COURSE_UPDATED', entityType: 'course', entityId: courseId, req });
    res.json({ message: 'Course updated' });
  } catch (err) {
    next(err);
  }
});

router.delete('/courses/:id', async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    await query('DELETE FROM courses WHERE id = ?', [courseId]);
    await logAudit({ userId: req.user.id, action: 'COURSE_DELETED', entityType: 'course', entityId: courseId, req });
    res.json({ message: 'Course deleted' });
  } catch (err) {
    next(err);
  }
});

router.post('/courses/:id/modules', async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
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

router.delete('/modules/:moduleId', async (req, res, next) => {
  try {
    await query('DELETE FROM course_modules WHERE id = ?', [Number(req.params.moduleId)]);
    res.json({ message: 'Module deleted' });
  } catch (err) {
    next(err);
  }
});

router.post('/courses/:id/lessons', async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const b = req.body;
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
        b.is_published !== false ? 1 : 0,
        Number(b.sort_order || 1),
        req.user.id,
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Lesson created' });
  } catch (err) {
    next(err);
  }
});

router.delete('/lessons/:lessonId', async (req, res, next) => {
  try {
    await query('DELETE FROM lessons WHERE id = ?', [Number(req.params.lessonId)]);
    res.json({ message: 'Lesson deleted' });
  } catch (err) {
    next(err);
  }
});

// ===================== ENROLLMENTS, ASSIGNMENTS, CERTIFICATES =====================
router.get('/enrollments', async (_req, res, next) => {
  try {
    const enrollments = await query(`
      SELECT e.*, u.full_name AS student_name, u.email AS student_email, sp.student_code,
             c.title AS course_title, p.receipt_number, p.amount, p.status AS payment_status
      FROM enrollments e
      JOIN users u ON u.id = e.student_id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN payments p ON p.id = e.payment_id
      ORDER BY e.enrolled_at DESC
    `);
    res.json({ enrollments });
  } catch (err) {
    next(err);
  }
});

router.post('/enrollments', async (req, res, next) => {
  try {
    const { student_id, course_id } = req.body;
    const receiptNo = generateReceiptNumber();
    await withTransaction(async (conn) => {
      const [payRes] = await conn.query(
        `INSERT INTO payments (student_id, course_id, receipt_number, gateway, amount, currency, status, paid_at)
         VALUES (?, ?, ?, 'manual', 0, 'INR', 'paid', NOW())`,
        [student_id, course_id, receiptNo]
      );
      await conn.query(
        `INSERT INTO enrollments (student_id, course_id, payment_id, status)
         VALUES (?, ?, ?, 'active')
         ON DUPLICATE KEY UPDATE status = 'active'`,
        [student_id, course_id, payRes.insertId]
      );
    });
    res.status(201).json({ message: 'Student enrolled manually' });
  } catch (err) {
    next(err);
  }
});

router.get('/assignments', async (_req, res, next) => {
  try {
    const assignments = await query(`
      SELECT a.*, c.title AS course_title, u.full_name AS teacher_name,
             (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id = a.id) AS submission_count,
             (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id = a.id AND s.status = 'graded') AS graded_count
      FROM assignments a
      JOIN courses c ON c.id = a.course_id
      JOIN users u ON u.id = a.teacher_id
      ORDER BY a.created_at DESC
    `);
    const submissions = await query(`
      SELECT s.*, a.title AS assignment_title, a.max_marks, c.title AS course_title,
             u.full_name AS student_name, sp.student_code
      FROM assignment_submissions s
      JOIN assignments a ON a.id = s.assignment_id
      JOIN courses c ON c.id = a.course_id
      JOIN users u ON u.id = s.student_id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      ORDER BY s.submitted_at DESC LIMIT 50
    `);
    res.json({ assignments, submissions });
  } catch (err) {
    next(err);
  }
});

router.get('/certificates', async (_req, res, next) => {
  try {
    const certificates = await query(`
      SELECT cert.*, sp.student_code, u.email AS student_email
      FROM certificates cert
      JOIN users u ON u.id = cert.student_id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      ORDER BY cert.issued_at DESC
    `);
    res.json({ certificates });
  } catch (err) {
    next(err);
  }
});

router.post('/certificates/issue', async (req, res, next) => {
  try {
    const { student_id, course_id } = req.body;
    const [[student]] = await query('SELECT id, full_name, email FROM users WHERE id = ?', [student_id]);
    const [[course]] = await query('SELECT id, title FROM courses WHERE id = ?', [course_id]);
    if (!student || !course) return res.status(404).json({ error: 'Student or course not found' });

    const [teachers] = await query(
      `SELECT u.id, u.full_name FROM course_teachers ct JOIN users u ON u.id = ct.teacher_id WHERE ct.course_id = ? LIMIT 1`,
      [course_id]
    );
    const teacherName = teachers ? teachers.full_name : 'Aarav Mehta';
    const teacherId = teachers ? teachers.id : null;
    const certCode = generateCertificateCode();

    await query(
      `INSERT INTO certificates (certificate_code, student_id, course_id, teacher_id, student_name, course_name, teacher_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE is_revoked = 0, issued_at = NOW()`,
      [certCode, student_id, course_id, teacherId, student.full_name, course.title, teacherName]
    );
    await createNotification({
      userId: student_id,
      title: 'Certificate Issued!',
      message: `Your certificate for "${course.title}" (${certCode}) is ready to download.`,
      type: 'certificate',
      linkUrl: '/student/certificates',
      emailTo: student.email,
    });
    res.status(201).json({ certificate_code: certCode, message: 'Certificate issued' });
  } catch (err) {
    next(err);
  }
});

router.patch('/certificates/:id/revoke', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { is_revoked } = req.body;
    await query('UPDATE certificates SET is_revoked = ? WHERE id = ?', [is_revoked ? 1 : 0, id]);
    res.json({ message: is_revoked ? 'Certificate revoked' : 'Certificate restored' });
  } catch (err) {
    next(err);
  }
});

// ===================== PAYMENTS & REFUNDS =====================
router.get('/payments/export/csv', async (_req, res, next) => {
  try {
    const rows = await query(`
      SELECT p.receipt_number, u.full_name AS student_name, u.email AS student_email,
             c.title AS course_title, p.gateway, p.razorpay_payment_id, p.amount, p.currency, p.status, p.paid_at, p.created_at
      FROM payments p
      JOIN users u ON u.id = p.student_id
      JOIN courses c ON c.id = p.course_id
      ORDER BY p.created_at DESC
    `);
    const csv = toCsv(
      [
        { key: 'receipt_number', label: 'Receipt No' },
        { key: 'student_name', label: 'Student' },
        { key: 'student_email', label: 'Email' },
        { key: 'course_title', label: 'Course' },
        { key: 'gateway', label: 'Gateway' },
        { key: 'razorpay_payment_id', label: 'Gateway Payment ID' },
        { key: 'amount', label: 'Amount' },
        { key: 'currency', label: 'Currency' },
        { key: 'status', label: 'Status' },
        { key: 'paid_at', label: 'Paid At' },
      ],
      rows
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="payments-report.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/payments', async (_req, res, next) => {
  try {
    const payments = await query(`
      SELECT p.*, u.full_name AS student_name, u.email AS student_email, sp.student_code,
             c.title AS course_title
      FROM payments p
      JOIN users u ON u.id = p.student_id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      JOIN courses c ON c.id = p.course_id
      ORDER BY p.created_at DESC
    `);
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/refund', async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);
    const rows = await query('SELECT * FROM payments WHERE id = ? LIMIT 1', [paymentId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Payment not found' });
    const payment = rows[0];
    if (payment.status !== 'paid') {
      return res.status(400).json({ error: 'Only paid transactions can be refunded' });
    }

    let refundId = `rfnd_manual_${Date.now()}`;
    if (payment.gateway === 'razorpay' && payment.razorpay_payment_id && isRazorpayConfigured()) {
      const rfnd = await razorpayClient.payments.refund(payment.razorpay_payment_id, {
        amount: Math.round(Number(payment.amount) * 100),
      });
      refundId = rfnd.id;
    }

    await withTransaction(async (conn) => {
      await conn.query(
        `UPDATE payments SET status = 'refunded', refund_id = ?, refunded_at = NOW() WHERE id = ?`,
        [refundId, paymentId]
      );
      await conn.query(
        `UPDATE enrollments SET status = 'refunded' WHERE payment_id = ?`,
        [paymentId]
      );
    });

    await logAudit({
      userId: req.user.id,
      action: 'PAYMENT_REFUNDED',
      entityType: 'payment',
      entityId: paymentId,
      details: { refund_id: refundId },
      req,
    });
    res.json({ refund_id: refundId, message: 'Refund processed and enrollment revoked' });
  } catch (err) {
    next(err);
  }
});

// ===================== INQUIRIES, SETTINGS, SERVICES, TESTIMONIALS, AUDIT =====================
router.get('/inquiries', async (_req, res, next) => {
  try {
    const inquiries = await query('SELECT * FROM inquiries ORDER BY created_at DESC');
    res.json({ inquiries });
  } catch (err) {
    next(err);
  }
});

router.patch('/inquiries/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status, admin_notes } = req.body;
    await query('UPDATE inquiries SET status = COALESCE(?, status), admin_notes = COALESCE(?, admin_notes) WHERE id = ?', [
      status || null,
      admin_notes !== undefined ? admin_notes : null,
      id,
    ]);
    res.json({ message: 'Inquiry updated' });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const rows = await query('SELECT * FROM website_settings ORDER BY setting_group ASC, setting_key ASC');
    res.json({ settings: rows });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const updates = req.body.settings || req.body;
    await withTransaction(async (conn) => {
      for (const [key, value] of Object.entries(updates)) {
        await conn.query(
          `INSERT INTO website_settings (setting_key, setting_value, updated_by)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
          [key, value !== null && value !== undefined ? String(value) : '', req.user.id]
        );
      }
    });
    await logAudit({ userId: req.user.id, action: 'SETTINGS_UPDATED', entityType: 'website_settings', req });
    res.json({ message: 'Website settings saved' });
  } catch (err) {
    next(err);
  }
});

router.get('/services', async (_req, res, next) => {
  try {
    const services = await query('SELECT * FROM services ORDER BY sort_order ASC');
    res.json({ services });
  } catch (err) {
    next(err);
  }
});

router.post('/services', async (req, res, next) => {
  try {
    const b = req.body;
    const result = await query(
      `INSERT INTO services (title, slug, short_description, description, icon, starting_price, delivery_time, features_json, is_featured, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.title,
        `${slugify(b.title)}-${Date.now().toString(36)}`,
        b.short_description || null,
        b.description || null,
        b.icon || 'Film',
        Number(b.starting_price || 0),
        b.delivery_time || null,
        JSON.stringify(b.features || []),
        b.is_featured !== false ? 1 : 0,
        b.is_active !== false ? 1 : 0,
        Number(b.sort_order || 1),
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Service added' });
  } catch (err) {
    next(err);
  }
});

router.put('/services/:id', async (req, res, next) => {
  try {
    const b = req.body;
    await query(
      `UPDATE services SET title = ?, short_description = ?, description = ?, starting_price = ?, delivery_time = ?, is_active = ? WHERE id = ?`,
      [b.title, b.short_description || null, b.description || null, Number(b.starting_price || 0), b.delivery_time || null, b.is_active !== false ? 1 : 0, Number(req.params.id)]
    );
    res.json({ message: 'Service updated' });
  } catch (err) {
    next(err);
  }
});

router.delete('/services/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM services WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Service deleted' });
  } catch (err) {
    next(err);
  }
});

router.get('/testimonials', async (_req, res, next) => {
  try {
    const testimonials = await query('SELECT * FROM testimonials ORDER BY created_at DESC');
    res.json({ testimonials });
  } catch (err) {
    next(err);
  }
});

router.post('/testimonials', async (req, res, next) => {
  try {
    const b = req.body;
    const result = await query(
      `INSERT INTO testimonials (name, role_title, company, avatar_url, rating, quote, course_name, is_featured, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.name,
        b.role_title || null,
        b.company || null,
        b.avatar_url || null,
        Number(b.rating || 5),
        b.quote,
        b.course_name || null,
        b.is_featured !== false ? 1 : 0,
        b.is_published !== false ? 1 : 0,
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Testimonial created' });
  } catch (err) {
    next(err);
  }
});

router.delete('/testimonials/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM testimonials WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Testimonial deleted' });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await query(`
      SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
      FROM audit_logs al
      LEFT JOIN users u ON u.id = al.user_id
      ORDER BY al.created_at DESC LIMIT 100
    `);
    res.json({ logs });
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
