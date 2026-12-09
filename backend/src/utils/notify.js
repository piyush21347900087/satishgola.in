const { query } = require('../config/db');
const { sendEmail } = require('../config/mailer');

async function createNotification({ userId, title, message, type = 'info', linkUrl = null, emailTo = null }) {
  try {
    await query(
      `INSERT INTO notifications (user_id, title, message, type, link_url)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, title, message, type, linkUrl]
    );
    if (emailTo) {
      await sendEmail({
        to: emailTo,
        subject: `${title} — Creative Editor Academy`,
        html: `<div style="font-family:Arial,sans-serif;background:#0c0c10;color:#f4f4f6;padding:24px;border-radius:12px;">
          <h2 style="color:#a855f7;margin:0 0 12px;">${title}</h2>
          <p style="line-height:1.6;color:#d4d4d8;">${message}</p>
          <p style="margin-top:20px;font-size:12px;color:#71717a;">Creative Editor Academy</p>
        </div>`,
      });
    }
  } catch (err) {
    console.error('Notification error:', err.message);
  }
}

async function notifyAdmins({ title, message, type = 'info', linkUrl = null }) {
  try {
    const admins = await query(
      `SELECT u.id, u.email FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.name = 'super_admin' AND u.status = 'active'`
    );
    for (const admin of admins) {
      await createNotification({ userId: admin.id, title, message, type, linkUrl });
    }
  } catch (err) {
    console.error('Admin notify error:', err.message);
  }
}

module.exports = { createNotification, notifyAdmins };
