const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');

async function loadUserContext(userId) {
  const rows = await query(
    `SELECT u.id, u.full_name, u.email, u.username, u.phone, u.avatar_url,
            u.status, u.must_change_password, u.last_login_at,
            r.name AS role,
            tp.teacher_code, tp.is_archived AS teacher_archived,
            sp.student_code
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
     LEFT JOIN student_profiles sp ON sp.user_id = u.id
     WHERE u.id = ? LIMIT 1`,
    [userId]
  );
  if (rows.length === 0) return null;
  const user = rows[0];
  if (user.role === 'teacher') {
    const perms = await query('SELECT * FROM teacher_permissions WHERE teacher_id = ? LIMIT 1', [user.id]);
    user.permissions = perms[0] || {};
  }
  return user;
}

function extractToken(req) {
  if (req.cookies && req.cookies.cea_token) {
    return req.cookies.cea_token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await loadUserContext(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'Account not found' });
    }
    if (user.status !== 'active' || user.teacher_archived) {
      return res.status(403).json({ error: 'Account is inactive, suspended, or archived' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await loadUserContext(decoded.sub);
      if (user && user.status === 'active' && !user.teacher_archived) {
        req.user = user;
      }
    }
  } catch {
    // Public visitors proceed unauthenticated
  }
  next();
}

module.exports = { requireAuth, optionalAuth, loadUserContext };
