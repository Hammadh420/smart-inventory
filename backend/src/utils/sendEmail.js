import nodemailer from 'nodemailer';

let transporter;

function getTransporter() {
  if (transporter) return transporter;
  const port = Number(process.env.SMTP_PORT) || 587;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465, // true for 465, false for 587 (STARTTLS)
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

export async function sendEmail({ to, subject, html }) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    throw new Error('SMTP is not configured (SMTP_HOST / SMTP_USER missing)');
  }
  return getTransporter().sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
  });
}

/**
 * Sends an email but never throws: an email failure must not break the main action
 * (e.g. an order is still placed if the confirmation email fails).
 * We await it because serverless functions may freeze once the response is sent.
 */
export async function safeSendEmail(options) {
  try {
    await sendEmail(options);
    return true;
  } catch (err) {
    console.error(`Email "${options.subject}" to ${options.to} failed:`, err.message);
    return false;
  }
}
