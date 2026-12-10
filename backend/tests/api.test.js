const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const http = require('http');

const app = require('../src/app');
const {
  generateCertificateCode,
  generateReceiptNumber,
  generateTemporaryPassword,
} = require('../src/utils/idGenerator');
const { toCsv, slugify, extractVideoEmbed } = require('../src/utils/csvExport');
const { generateCertificatePdfBuffer, generateReceiptPdfBuffer } = require('../src/utils/pdfGenerator');
const { verifyPaymentSignature } = require('../src/config/razorpay');
const { translateMySqlToPg } = require('../src/utils/sqlCompat');
const env = require('../src/config/env');

test('ID generators produce expected formats', () => {
  const cert = generateCertificateCode();
  assert.match(cert, /^CEA-\d{4}-[A-F0-9]{6}$/);

  const rcpt = generateReceiptNumber();
  assert.match(rcpt, /^RCPT-\d{8}-[A-F0-9]{6}$/);

  const pwd = generateTemporaryPassword();
  assert.ok(pwd.length >= 12);
});

test('Video URL embed extractor parses YouTube and Vimeo', () => {
  assert.equal(extractVideoEmbed('youtube', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractVideoEmbed('youtube', 'https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractVideoEmbed('vimeo', 'https://vimeo.com/76979871'), '76979871');
  assert.equal(slugify('Adobe Premiere Pro 2026!'), 'adobe-premiere-pro-2026');
});

test('CSV export properly escapes commas and quotes', () => {
  const csv = toCsv(
    [
      { key: 'name', label: 'Name' },
      { key: 'note', label: 'Note' },
    ],
    [{ name: 'Aarav', note: 'Cinema, "4K"' }]
  );
  assert.equal(csv, 'Name,Note\r\nAarav,"Cinema, ""4K"""');
});

test('Razorpay HMAC-SHA256 signature verification validates accurately', () => {
  const origSecret = env.razorpay.keySecret;
  env.razorpay.keySecret = 'test_secret_123';
  const orderId = 'order_ABC123';
  const paymentId = 'pay_XYZ789';
  const validSig = crypto.createHmac('sha256', 'test_secret_123').update(`${orderId}|${paymentId}`).digest('hex');

  assert.equal(verifyPaymentSignature({ orderId, paymentId, signature: validSig }), true);
  assert.equal(verifyPaymentSignature({ orderId, paymentId, signature: '0'.repeat(validSig.length) }), false);
  env.razorpay.keySecret = origSecret;
});

test('SQL compatibility translator converts MySQL queries cleanly to PostgreSQL', () => {
  const upsertSql = translateMySqlToPg(
    `INSERT INTO website_settings (setting_key, setting_value, updated_by)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`
  );
  assert.match(upsertSql, /ON CONFLICT \(setting_key\) DO UPDATE SET setting_value = EXCLUDED\.setting_value/);
  assert.match(upsertSql, /\$1, \$2, \$3/);

  const ignoreSql = translateMySqlToPg('INSERT IGNORE INTO roles (name, description) VALUES (?, ?)');
  assert.match(ignoreSql, /^INSERT INTO roles .* ON CONFLICT DO NOTHING$/);

  const aggSql = translateMySqlToPg("SELECT GROUP_CONCAT(u.full_name SEPARATOR ', ') FROM users u WHERE u.email LIKE ?");
  assert.match(aggSql, /STRING_AGG\(u\.full_name, ', '\)/);
  assert.match(aggSql, /ILIKE \$1/);
});

test('PDF certificate and receipt generators produce valid PDF buffers', async () => {
  const certBuf = await generateCertificatePdfBuffer(
    {
      certificate_code: 'CEA-2026-AABBCC',
      student_name: 'Riya Kapoor',
      course_name: 'DaVinci Resolve Mastery',
      teacher_name: 'Aarav Mehta',
      issued_at: new Date(),
    },
    'http://localhost:5173/verify-certificate/CEA-2026-AABBCC'
  );
  assert.ok(certBuf.slice(0, 4).toString() === '%PDF');

  const rcptBuf = await generateReceiptPdfBuffer({
    receipt_number: 'RCPT-20261209-112233',
    student_name: 'Riya Kapoor',
    student_email: 'riya@example.com',
    course_title: 'DaVinci Resolve Mastery',
    gateway: 'razorpay',
    razorpay_payment_id: 'pay_123',
    status: 'paid',
    amount: 3999,
    currency: 'INR',
    paid_at: new Date(),
  });
  assert.ok(rcptBuf.slice(0, 4).toString() === '%PDF');
});

test('Protected RBAC endpoints reject unauthenticated requests with 401', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');

    const adminRes = await fetch(`http://127.0.0.1:${port}/api/admin/overview`);
    assert.equal(adminRes.status, 401);

    const teacherRes = await fetch(`http://127.0.0.1:${port}/api/teacher/dashboard`);
    assert.equal(teacherRes.status, 401);

    const studentRes = await fetch(`http://127.0.0.1:${port}/api/student/dashboard`);
    assert.equal(studentRes.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
