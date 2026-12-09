const crypto = require('crypto');

async function generateTeacherCode(conn) {
  const year = new Date().getFullYear();
  const prefix = `TEACHER-${year}-`;
  const [rows] = await conn.query(
    `SELECT teacher_code FROM teacher_profiles
     WHERE teacher_code LIKE ?
     ORDER BY teacher_code DESC LIMIT 1 FOR UPDATE`,
    [`${prefix}%`]
  );
  let nextSeq = 1;
  if (rows.length > 0) {
    const parts = rows[0].teacher_code.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(lastNum)) nextSeq = lastNum + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

async function generateStudentCode(conn) {
  const year = new Date().getFullYear();
  const prefix = `STUDENT-${year}-`;
  const [rows] = await conn.query(
    `SELECT student_code FROM student_profiles
     WHERE student_code LIKE ?
     ORDER BY student_code DESC LIMIT 1 FOR UPDATE`,
    [`${prefix}%`]
  );
  let nextSeq = 1;
  if (rows.length > 0) {
    const parts = rows[0].student_code.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(lastNum)) nextSeq = lastNum + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

function generateCertificateCode() {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CEA-${year}-${rand}`;
}

function generateReceiptNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RCPT-${datePart}-${rand}`;
}

function generateTemporaryPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const specials = '@#$!';
  let pwd = '';
  for (let i = 0; i < 10; i++) {
    pwd += chars[crypto.randomInt(0, chars.length)];
  }
  pwd += specials[crypto.randomInt(0, specials.length)];
  pwd += String(crypto.randomInt(10, 99));
  return pwd;
}

module.exports = {
  generateTeacherCode,
  generateStudentCode,
  generateCertificateCode,
  generateReceiptNumber,
  generateTemporaryPassword,
};
