const { query } = require('../config/db');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied for your role' });
    }
    next();
  };
}

function requireTeacherPermission(permissionKey) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (req.user.role === 'super_admin') {
      return next();
    }
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Teacher or Admin permission required' });
    }
    if (!req.user.permissions || !req.user.permissions[permissionKey]) {
      return res.status(403).json({
        error: `Permission denied: missing ${permissionKey} privilege. Contact Super Admin.`,
      });
    }
    next();
  };
}

async function ensureTeacherAssignedToCourse(teacherId, courseId) {
  const rows = await query(
    'SELECT id FROM course_teachers WHERE teacher_id = ? AND course_id = ? LIMIT 1',
    [teacherId, courseId]
  );
  return rows.length > 0;
}

module.exports = {
  requireRole,
  requireTeacherPermission,
  ensureTeacherAssignedToCourse,
};
