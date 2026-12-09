const express = require('express');
const env = require('../config/env');
const { query, withTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const {
  razorpayClient,
  isRazorpayConfigured,
  verifyPaymentSignature,
  verifyWebhookSignature,
} = require('../config/razorpay');
const { generateReceiptNumber } = require('../utils/idGenerator');
const { generateReceiptPdfBuffer } = require('../utils/pdfGenerator');
const { createNotification, notifyAdmins } = require('../utils/notify');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// Free course instant enrollment
router.post('/enroll-free', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const courseId = Number(req.body.course_id);
    const studentId = req.user.id;

    const courses = await query('SELECT * FROM courses WHERE id = ? AND is_published = 1 LIMIT 1', [courseId]);
    if (courses.length === 0) return res.status(404).json({ error: 'Course not found' });
    const course = courses[0];

    const effectivePrice = course.is_free ? 0 : Number(course.discount_price ?? course.price);
    if (!course.is_free && effectivePrice > 0) {
      return res.status(400).json({ error: 'This is a paid course. Complete Razorpay checkout to enroll.' });
    }

    const receiptNo = generateReceiptNumber();
    await withTransaction(async (conn) => {
      const [existing] = await conn.query(
        `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('active', 'completed') LIMIT 1`,
        [studentId, courseId]
      );
      if (existing.length > 0) return;

      const [payRes] = await conn.query(
        `INSERT INTO payments (student_id, course_id, receipt_number, gateway, amount, currency, status, paid_at)
         VALUES (?, ?, ?, 'free', 0, 'INR', 'paid', NOW())`,
        [studentId, courseId, receiptNo]
      );
      await conn.query(
        `INSERT INTO enrollments (student_id, course_id, payment_id, status)
         VALUES (?, ?, ?, 'active')
         ON DUPLICATE KEY UPDATE status = 'active', payment_id = VALUES(payment_id)`,
        [studentId, courseId, payRes.insertId]
      );
    });

    await createNotification({
      userId: studentId,
      title: 'Course Enrolled',
      message: `You have been enrolled in "${course.title}". Start learning now!`,
      type: 'enrollment',
      linkUrl: `/student/learn/${courseId}`,
      emailTo: req.user.email,
    });
    await notifyAdmins({
      title: 'New Free Enrollment',
      message: `${req.user.full_name} enrolled in "${course.title}".`,
      type: 'enrollment',
      linkUrl: '/admin/enrollments',
    });

    const teachers = await query('SELECT teacher_id FROM course_teachers WHERE course_id = ?', [courseId]);
    for (const t of teachers) {
      await createNotification({
        userId: t.teacher_id,
        title: 'New Student Enrolled',
        message: `${req.user.full_name} enrolled in "${course.title}".`,
        type: 'enrollment',
        linkUrl: '/teacher/students',
      });
    }

    res.status(201).json({ message: 'Enrolled successfully', course_id: courseId });
  } catch (err) {
    next(err);
  }
});

// Create Razorpay Order for paid course
router.post('/create-order', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const courseId = Number(req.body.course_id);
    const studentId = req.user.id;

    const courses = await query('SELECT * FROM courses WHERE id = ? AND is_published = 1 LIMIT 1', [courseId]);
    if (courses.length === 0) return res.status(404).json({ error: 'Course not found' });
    const course = courses[0];

    const already = await query(
      `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('active', 'completed') LIMIT 1`,
      [studentId, courseId]
    );
    if (already.length > 0) {
      return res.status(409).json({ error: 'You are already enrolled in this course' });
    }

    const amountInr = Number(course.discount_price ?? course.price);
    if (course.is_free || amountInr <= 0) {
      return res.status(400).json({ error: 'Course is free; use free enrollment endpoint' });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        error: 'Razorpay gateway keys are not configured in backend .env (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).',
      });
    }

    const receiptNo = generateReceiptNumber();
    const order = await razorpayClient.orders.create({
      amount: Math.round(amountInr * 100),
      currency: 'INR',
      receipt: receiptNo,
      notes: {
        course_id: String(courseId),
        student_id: String(studentId),
      },
    });

    await query(
      `INSERT INTO payments (student_id, course_id, receipt_number, gateway, razorpay_order_id, amount, currency, status)
       VALUES (?, ?, ?, 'razorpay', ?, ?, 'created', 'created')`,
      [studentId, courseId, receiptNo, order.id, amountInr]
    );

    res.json({
      key_id: env.razorpay.keyId,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: receiptNo,
      course: { id: course.id, title: course.title },
      prefill: {
        name: req.user.full_name,
        email: req.user.email,
        contact: req.user.phone || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

async function finalizePaidOrder({ orderId, paymentId, signature, req }) {
  return withTransaction(async (conn) => {
    const [payRows] = await conn.query(
      'SELECT * FROM payments WHERE razorpay_order_id = ? LIMIT 1 FOR UPDATE',
      [orderId]
    );
    if (payRows.length === 0) {
      const err = new Error('Payment order record not found');
      err.statusCode = 404;
      throw err;
    }
    const payment = payRows[0];
    if (payment.status === 'paid') {
      return { payment, alreadyPaid: true };
    }

    await conn.query(
      `UPDATE payments
       SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'paid', paid_at = NOW()
       WHERE id = ?`,
      [paymentId, signature || null, payment.id]
    );

    await conn.query(
      `INSERT INTO enrollments (student_id, course_id, payment_id, status)
       VALUES (?, ?, ?, 'active')
       ON DUPLICATE KEY UPDATE status = 'active', payment_id = VALUES(payment_id)`,
      [payment.student_id, payment.course_id, payment.id]
    );

    return { payment, alreadyPaid: false };
  });
}

// Verify Razorpay checkout signature
router.post('/verify', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay verification fields' });
    }

    const isValid = verifyPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });
    if (!isValid) {
      await query(
        `UPDATE payments SET status = 'failed', failure_reason = 'Invalid signature' WHERE razorpay_order_id = ?`,
        [razorpay_order_id]
      );
      return res.status(400).json({ error: 'Payment signature verification failed' });
    }

    const { payment, alreadyPaid } = await finalizePaidOrder({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      req,
    });

    if (!alreadyPaid) {
      const [[course]] = await query('SELECT title FROM courses WHERE id = ?', [payment.course_id]);
      await createNotification({
        userId: payment.student_id,
        title: 'Payment Confirmed & Course Unlocked',
        message: `Receipt ${payment.receipt_number}: You are now enrolled in "${course?.title}".`,
        type: 'payment',
        linkUrl: `/student/learn/${payment.course_id}`,
        emailTo: req.user.email,
      });
      await notifyAdmins({
        title: 'Payment Received',
        message: `${req.user.full_name} paid INR ${payment.amount} for "${course?.title}".`,
        type: 'payment',
        linkUrl: '/admin/payments',
      });
      const teachers = await query('SELECT teacher_id FROM course_teachers WHERE course_id = ?', [payment.course_id]);
      for (const t of teachers) {
        await createNotification({
          userId: t.teacher_id,
          title: 'New Course Enrollment',
          message: `${req.user.full_name} joined "${course?.title}".`,
          type: 'enrollment',
          linkUrl: '/teacher/students',
        });
      }
      await logAudit({
        userId: req.user.id,
        action: 'PAYMENT_VERIFIED',
        entityType: 'payment',
        entityId: payment.id,
        details: { order_id: razorpay_order_id, payment_id: razorpay_payment_id, amount: payment.amount },
        req,
      });
    }

    res.json({ verified: true, course_id: payment.course_id, receipt_number: payment.receipt_number });
  } catch (err) {
    next(err);
  }
});

// Record failed payment attempt
router.post('/failed', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const { razorpay_order_id, reason } = req.body;
    if (razorpay_order_id) {
      await query(
        `UPDATE payments SET status = 'failed', failure_reason = ? WHERE razorpay_order_id = ? AND student_id = ? AND status = 'created'`,
        [reason || 'Payment cancelled or failed', razorpay_order_id, req.user.id]
      );
    }
    res.json({ recorded: true });
  } catch (err) {
    next(err);
  }
});

// Razorpay Webhook (expects raw JSON body attached in app.js)
router.post('/webhook', async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);
    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }
    const event = req.body;
    if (event.event === 'payment.captured') {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) {
        await finalizePaidOrder({
          orderId: entity.order_id,
          paymentId: entity.id,
          signature: 'webhook_verified',
          req,
        });
      }
    } else if (event.event === 'payment.failed') {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id) {
        await query(
          `UPDATE payments SET status = 'failed', failure_reason = ? WHERE razorpay_order_id = ? AND status = 'created'`,
          [entity.error_description || 'Payment failed', entity.order_id]
        );
      }
    }
    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
});

// Download PDF receipt
router.get('/:id/receipt', requireAuth, async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);
    const rows = await query(
      `SELECT p.*, u.full_name AS student_name, u.email AS student_email, c.title AS course_title
       FROM payments p
       JOIN users u ON u.id = p.student_id
       JOIN courses c ON c.id = p.course_id
       WHERE p.id = ? LIMIT 1`,
      [paymentId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Payment not found' });
    const payment = rows[0];

    if (req.user.role !== 'super_admin' && payment.student_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const pdfBuf = await generateReceiptPdfBuffer(payment);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${payment.receipt_number}.pdf"`);
    res.send(pdfBuf);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
