const Razorpay = require('razorpay');
const crypto = require('crypto');
const env = require('./env');

let razorpayClient = null;
if (env.razorpay.keyId && env.razorpay.keySecret) {
  razorpayClient = new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

function isRazorpayConfigured() {
  return Boolean(
    razorpayClient &&
      env.razorpay.keyId &&
      !env.razorpay.keyId.includes('xxxxx') &&
      env.razorpay.keySecret &&
      !env.razorpay.keySecret.includes('xxxxx')
  );
}

function verifyPaymentSignature({ orderId, paymentId, signature }) {
  if (!env.razorpay.keySecret) return false;
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(body)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature || ''));
}

function verifyWebhookSignature(rawBody, signature) {
  if (!env.razorpay.webhookSecret || !signature) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');
  if (expected.length !== signature.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

module.exports = {
  razorpayClient,
  isRazorpayConfigured,
  verifyPaymentSignature,
  verifyWebhookSignature,
};
