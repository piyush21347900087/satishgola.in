const { query } = require('../config/db');

async function logAudit({ userId = null, action, entityType = null, entityId = null, details = null, req = null }) {
  try {
    const ip = req ? (req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || null) : null;
    const ua = req ? (req.headers['user-agent']?.slice(0, 250) || null) : null;
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        action,
        entityType,
        entityId ? String(entityId) : null,
        details ? JSON.stringify(details) : null,
        ip,
        ua,
      ]
    );
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

module.exports = { logAudit };
