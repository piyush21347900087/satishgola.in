const express = require('express');
const env = require('../config/env');
const { query } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { generateCertificatePdfBuffer } = require('../utils/pdfGenerator');

const router = express.Router();

router.get('/:certificateCode/pdf', requireAuth, async (req, res, next) => {
  try {
    const code = req.params.certificateCode.trim().toUpperCase();
    const rows = await query('SELECT * FROM certificates WHERE certificate_code = ? LIMIT 1', [code]);
    if (rows.length === 0) return res.status(404).json({ error: 'Certificate not found' });
    const cert = rows[0];

    if (req.user.role !== 'super_admin' && cert.student_id !== req.user.id && cert.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (cert.is_revoked) {
      return res.status(403).json({ error: 'This certificate has been revoked' });
    }

    const verifyUrl = `${env.frontendUrl}/verify-certificate/${cert.certificate_code}`;
    const pdfBuf = await generateCertificatePdfBuffer(cert, verifyUrl);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificate_code}.pdf"`);
    res.send(pdfBuf);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
