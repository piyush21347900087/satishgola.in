const nodemailer = require('nodemailer');
const env = require('./env');

let transporter = null;

if (env.smtp.host && env.smtp.user) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

async function sendEmail({ to, subject, html, text }) {
  if (!transporter || !to) {
    return { delivered: false, reason: 'SMTP not configured' };
  }
  try {
    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: text || html?.replace(/<[^>]+>/g, ''),
      html,
    });
    return { delivered: true, messageId: info.messageId };
  } catch (err) {
    console.error('Email delivery error:', err.message);
    return { delivered: false, reason: err.message };
  }
}

module.exports = { sendEmail };
