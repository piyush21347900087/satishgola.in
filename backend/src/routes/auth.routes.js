const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { z } = require('zod');
const env = require('../config/env');
const { query, withTransaction } = require('../config/db');
const { validate } = require('../middleware/validate');
const { requireAuth, loadUserContext } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const { generateStudentCode } = require('../utils/idGenerator');
const { logAudit } = require('../utils/audit');
const { notifyAdmins } = require('../utils/notify');
const { sendEmail } = require('../config/mailer');

const router = express.Router();

function issueAuthCookieAndToken(res, user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
  res.cookie('cea_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

const registerSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().min(7).max(30).optional().or(z.literal('')),
  password: z.string().min(8).max(100),
  skill_level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  city: z.string().trim().max(120).optional(),
});

router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { full_name, email, phone, password, skill_level, city } = req.body;
    const normalizedEmail = email.toLowerCase();

    const created = await withTransaction(async (conn) => {
      const [existing] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [normalizedEmail]);
      if (existing.length > 0) {
        const err = new Error('An account with this email already exists');
        err.statusCode = 409;
        throw err;
      }

      const [[studentRole]] = await conn.query('SELECT id FROM roles WHERE name = ? LIMIT 1', ['student']);
      if (!studentRole) throw new Error('Student role not configured');

      const hash = await bcrypt.hash(password, 12);
      const [userRes] = await conn.query(
        `INSERT INTO users (role_id, full_name, email, phone, password_hash, status)
         VALUES (?, ?, ?, ?, ?, 'active')`,
        [studentRole.id, full_name, normalizedEmail, phone || null, hash]
      );
      const userId = userRes.insertId;
      const studentCode = await generateStudentCode(conn);

      await conn.query(
        `INSERT INTO student_profiles (user_id, student_code, skill_level, city)
         VALUES (?, ?, ?, ?)`,
        [userId, studentCode, skill_level || 'beginner', city || null]
      );

      return { userId, studentCode };
    });

    const user = await loadUserContext(created.userId);
    const token = issueAuthCookieAndToken(res, user);

    await logAudit({
      userId: user.id,
      action: 'STUDENT_REGISTERED',
      entityType: 'user',
      entityId: user.id,
      details: { student_code: created.studentCode },
      req,
    });
    await notifyAdmins({
      title: 'New Student Registered',
      message: `${user.full_name} (${created.studentCode}) joined Creative Editor Academy.`,
      type: 'student',
      linkUrl: '/admin/students',
    });

    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  identifier: z.string().trim().min(2).max(191),
  password: z.string().min(1).max(200),
  expectedRole: z.enum(['super_admin', 'teacher', 'student']).optional(),
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { identifier, password, expectedRole } = req.body;
    const trimmed = identifier.trim();

    const rows = await query(
      `SELECT u.id, u.password_hash, u.status, r.name AS role,
              tp.teacher_code, tp.is_archived AS teacher_archived
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       WHERE u.email = ? OR u.username = ? OR tp.teacher_code = ? OR sp.student_code = ?
       LIMIT 1`,
      [trimmed.toLowerCase(), trimmed, trimmed.toUpperCase(), trimmed.toUpperCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const account = rows[0];
    const valid = await bcrypt.compare(password, account.password_hash);
    if (!valid) {
      await logAudit({
        userId: account.id,
        action: 'LOGIN_FAILED',
        entityType: 'user',
        entityId: account.id,
        req,
      });
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (account.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended. Please contact the administrator.' });
    }
    if (account.status !== 'active' || account.teacher_archived) {
      return res.status(403).json({ error: 'Your account is inactive or archived.' });
    }
    if (expectedRole && account.role !== expectedRole) {
      return res.status(403).json({
        error: `This login portal is restricted to ${expectedRole.replace('_', ' ')} accounts.`,
      });
    }

    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [account.id]);
    const user = await loadUserContext(account.id);
    const token = issueAuthCookieAndToken(res, user);

    await logAudit({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'user',
      entityId: user.id,
      details: { role: user.role },
      req,
    });

    res.json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('cea_token');
  res.json({ message: 'Logged out successfully' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

const forgotSchema = z.object({
  identifier: z.string().trim().min(3).max(191),
});

router.post('/forgot-password', authLimiter, validate(forgotSchema), async (req, res, next) => {
  try {
    const trimmed = req.body.identifier.trim();
    const rows = await query(
      `SELECT u.id, u.email, u.full_name
       FROM users u
       LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       WHERE u.email = ? OR tp.teacher_code = ? OR sp.student_code = ?
       LIMIT 1`,
      [trimmed.toLowerCase(), trimmed.toUpperCase(), trimmed.toUpperCase()]
    );

    if (rows.length > 0) {
      const target = rows[0];
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      await query(
        `UPDATE users SET reset_token_hash = ?, reset_token_expires_at = DATE_ADD(NOW(), INTERVAL 1 HOUR)
         WHERE id = ?`,
        [tokenHash, target.id]
      );
      const resetLink = `${env.frontendUrl}/login?resetToken=${rawToken}`;
      await sendEmail({
        to: target.email,
        subject: 'Password Reset Request — Creative Editor Academy',
        html: `<p>Hello ${target.full_name},</p>
          <p>Use this link to reset your password (valid for 1 hour):</p>
          <p><a href="${resetLink}">${resetLink}</a></p>`,
      });
    }

    res.json({
      message: 'If an account matches that email or ID, password reset instructions have been sent.',
    });
  } catch (err) {
    next(err);
  }
});

const resetSchema = z.object({
  token: z.string().min(10),
  new_password: z.string().min(8).max(100),
});

router.post('/reset-password', authLimiter, validate(resetSchema), async (req, res, next) => {
  try {
    const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const rows = await query(
      `SELECT id FROM users
       WHERE reset_token_hash = ? AND reset_token_expires_at > NOW() LIMIT 1`,
      [tokenHash]
    );
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }
    const newHash = await bcrypt.hash(req.body.new_password, 12);
    await query(
      `UPDATE users
       SET password_hash = ?, must_change_password = 0, reset_token_hash = NULL, reset_token_expires_at = NULL
       WHERE id = ?`,
      [newHash, rows[0].id]
    );
    await logAudit({ userId: rows[0].id, action: 'PASSWORD_RESET', entityType: 'user', entityId: rows[0].id, req });
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8).max(100),
});

router.post('/change-password', requireAuth, validate(changePasswordSchema), async (req, res, next) => {
  try {
    const rows = await query('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    const valid = await bcrypt.compare(req.body.current_password, rows[0].password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const newHash = await bcrypt.hash(req.body.new_password, 12);
    await query('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [newHash, req.user.id]);
    await logAudit({ userId: req.user.id, action: 'PASSWORD_CHANGED', entityType: 'user', entityId: req.user.id, req });
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
