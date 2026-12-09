const PDFDocument = require('pdfkit');

function generateCertificatePdfBuffer(cert, verifyUrl) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 40 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width;
    const H = doc.page.height;

    // Luxury dark canvas
    doc.rect(0, 0, W, H).fill('#09090d');
    // Outer purple frame
    doc.lineWidth(3).strokeColor('#9333ea').rect(24, 24, W - 48, H - 48).stroke();
    doc.lineWidth(0.8).strokeColor('#581c87').rect(34, 34, W - 68, H - 68).stroke();

    // Header brand
    doc.fillColor('#c084fc').fontSize(13).font('Helvetica-Bold')
      .text('CREATIVE EDITOR ACADEMY', 0, 72, { align: 'center', characterSpacing: 4 });

    doc.fillColor('#ffffff').fontSize(34).font('Helvetica-Bold')
      .text('CERTIFICATE OF COMPLETION', 0, 112, { align: 'center' });

    doc.fillColor('#a1a1aa').fontSize(13).font('Helvetica')
      .text('THIS IS TO PROUDLY CERTIFY THAT', 0, 175, { align: 'center', characterSpacing: 2 });

    doc.fillColor('#f8fafc').fontSize(32).font('Helvetica-Bold')
      .text(cert.student_name, 0, 210, { align: 'center' });

    doc.moveTo(W / 2 - 170, 258).lineTo(W / 2 + 170, 258).lineWidth(1.5).strokeColor('#9333ea').stroke();

    doc.fillColor('#d4d4d8').fontSize(14).font('Helvetica')
      .text('has successfully completed all studio modules, practical projects, and assessment requirements for', 70, 282, {
        align: 'center',
        width: W - 140,
      });

    doc.fillColor('#c084fc').fontSize(22).font('Helvetica-Bold')
      .text(cert.course_name, 70, 326, { align: 'center', width: W - 140 });

    // Footer metadata columns
    const footerY = 430;
    doc.fillColor('#a1a1aa').fontSize(10).font('Helvetica').text('LEAD INSTRUCTOR', 90, footerY);
    doc.fillColor('#ffffff').fontSize(14).font('Helvetica-Bold').text(cert.teacher_name, 90, footerY + 18);

    doc.fillColor('#a1a1aa').fontSize(10).font('Helvetica').text('DATE OF ISSUE', W / 2 - 70, footerY, { width: 140, align: 'center' });
    doc.fillColor('#ffffff').fontSize(14).font('Helvetica-Bold').text(
      new Date(cert.issued_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }),
      W / 2 - 70,
      footerY + 18,
      { width: 140, align: 'center' }
    );

    doc.fillColor('#a1a1aa').fontSize(10).font('Helvetica').text('CERTIFICATE ID', W - 260, footerY, { width: 170, align: 'right' });
    doc.fillColor('#c084fc').fontSize(13).font('Helvetica-Bold').text(cert.certificate_code, W - 260, footerY + 18, { width: 170, align: 'right' });

    doc.fillColor('#71717a').fontSize(9).font('Helvetica')
      .text(`Verify online: ${verifyUrl}`, 0, H - 64, { align: 'center' });

    doc.end();
  });
}

function generateReceiptPdfBuffer(payment) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fillColor('#9333ea').fontSize(20).font('Helvetica-Bold').text('CREATIVE EDITOR ACADEMY');
    doc.fillColor('#52525b').fontSize(10).font('Helvetica').text('Official Payment Receipt');
    doc.moveDown(1.5);

    doc.fillColor('#18181b').fontSize(12).font('Helvetica-Bold').text(`Receipt No: ${payment.receipt_number}`);
    doc.font('Helvetica').fontSize(11)
      .text(`Date: ${new Date(payment.paid_at || payment.created_at).toLocaleString('en-IN')}`)
      .text(`Student: ${payment.student_name} (${payment.student_email})`)
      .text(`Course: ${payment.course_title}`)
      .text(`Gateway: ${String(payment.gateway).toUpperCase()}`)
      .text(`Payment ID: ${payment.razorpay_payment_id || 'FREE-ENROLLMENT'}`)
      .text(`Status: ${String(payment.status).toUpperCase()}`);

    doc.moveDown(1);
    doc.fontSize(14).font('Helvetica-Bold').text(`Amount Paid: ${payment.currency} ${Number(payment.amount).toFixed(2)}`);
    doc.moveDown(2);
    doc.fontSize(9).font('Helvetica').fillColor('#71717a')
      .text('Thank you for learning with Creative Editor Academy. This is a system-generated receipt.');

    doc.end();
  });
}

module.exports = { generateCertificatePdfBuffer, generateReceiptPdfBuffer };
