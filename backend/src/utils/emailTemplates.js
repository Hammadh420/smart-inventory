import { clientUrl, orderCode } from './helpers.js';

const APP_NAME = process.env.APP_NAME || 'Smart Inventory';

const esc = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const money = (n) => Number(n || 0).toFixed(2);

const button = (href, label) => `
  <p style="margin:28px 0;text-align:center">
    <a href="${href}" style="background:#2563eb;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;display:inline-block">${label}</a>
  </p>
  <p style="font-size:12px;color:#6b7280">If the button doesn't work, copy this link into your browser:<br><a href="${href}" style="color:#2563eb;word-break:break-all">${href}</a></p>`;

const layout = (title, body) => `
<!doctype html>
<html><body style="margin:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0"><tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden">
      <tr><td style="background:#111827;color:#ffffff;padding:18px 28px;font-size:20px;font-weight:700">${APP_NAME}</td></tr>
      <tr><td style="padding:28px">
        <h2 style="margin-top:0;font-size:20px">${title}</h2>
        ${body}
      </td></tr>
      <tr><td style="padding:16px 28px;background:#f9fafb;font-size:12px;color:#6b7280">This is an automated message from ${APP_NAME}. Please do not reply.</td></tr>
    </table>
  </td></tr></table>
</body></html>`;

const itemsTable = (order) => `
  <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;margin:16px 0">
    <tr style="background:#f3f4f6;text-align:left"><th>Product</th><th>Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Subtotal</th></tr>
    ${order.items
      .map(
        (i) => `<tr style="border-bottom:1px solid #e5e7eb">
          <td>${esc(i.name)}</td><td>${i.quantity}</td>
          <td style="text-align:right">${money(i.price)}</td>
          <td style="text-align:right">${money(i.price * i.quantity)}</td></tr>`
      )
      .join('')}
    <tr><td colspan="3" style="text-align:right;font-weight:700">Total</td><td style="text-align:right;font-weight:700">${money(order.totalAmount)}</td></tr>
  </table>`;

export const verificationEmail = (name, token) => {
  const link = `${clientUrl()}/verify-email/${token}`;
  return {
    subject: `Verify your ${APP_NAME} account`,
    html: layout(
      'Confirm your email address',
      `<p>Hi ${esc(name)},</p>
       <p>Thanks for signing up! Please verify your email address to activate your account. This link expires in 24 hours.</p>
       ${button(link, 'Verify Email')}`
    ),
  };
};

export const verifiedEmail = (name) => ({
  subject: 'Your account has been verified',
  html: layout(
    'Email verified successfully',
    `<p>Hi ${esc(name)},</p>
     <p>Your email address has been verified. You can now log in and start shopping.</p>
     ${button(`${clientUrl()}/login`, 'Log In')}`
  ),
});

export const resetPasswordEmail = (name, token) => {
  const link = `${clientUrl()}/reset-password/${token}`;
  return {
    subject: 'Reset your password',
    html: layout(
      'Password reset request',
      `<p>Hi ${esc(name)},</p>
       <p>We received a request to reset your password. Click the button below to choose a new one. This link expires in 1 hour.</p>
       ${button(link, 'Reset Password')}
       <p>If you didn't request this, you can safely ignore this email.</p>`
    ),
  };
};

export const passwordChangedEmail = (name) => ({
  subject: 'Your password was changed',
  html: layout(
    'Password changed',
    `<p>Hi ${esc(name)},</p>
     <p>The password for your ${APP_NAME} account was changed on ${new Date().toUTCString()}.</p>
     <p>If you did not make this change, please reset your password immediately and contact support.</p>
     ${button(`${clientUrl()}/forgot-password`, 'Reset Password')}`
  ),
});

export const orderConfirmationEmail = (name, order) => ({
  subject: `Order confirmed ${orderCode(order._id)}`,
  html: layout(
    'Thank you for your order!',
    `<p>Hi ${esc(name)},</p>
     <p>We've received your order <strong>${orderCode(order._id)}</strong> and it is now <strong>${order.status}</strong>.</p>
     ${itemsTable(order)}
     <p><strong>Shipping to:</strong><br>
       ${esc(order.shippingAddress.fullName)}<br>
       ${esc(order.shippingAddress.street)}, ${esc(order.shippingAddress.city)} ${esc(order.shippingAddress.postalCode)}<br>
       ${esc(order.shippingAddress.country)} &middot; ${esc(order.shippingAddress.phone)}</p>
     <p><strong>Payment:</strong> ${esc(order.paymentMethod)}</p>
     ${button(`${clientUrl()}/orders/${order._id}`, 'View Order')}`
  ),
});

const statusMessages = {
  Pending: 'Your order has been received and is waiting to be processed.',
  Processing: 'Good news! We are now preparing your order.',
  Shipped: 'Your order is on its way.',
  Delivered: 'Your order has been delivered. We hope you enjoy it!',
  Cancelled: 'Your order has been cancelled. If you have questions, please contact support.',
};

export const orderStatusEmail = (name, order, note = '') => ({
  subject: `Order ${orderCode(order._id)} is now ${order.status}`,
  html: layout(
    `Order status: ${order.status}`,
    `<p>Hi ${esc(name)},</p>
     <p>${statusMessages[order.status] || 'Your order status has been updated.'}</p>
     ${note ? `<p><strong>Note:</strong> ${esc(note)}</p>` : ''}
     ${itemsTable(order)}
     ${button(`${clientUrl()}/orders/${order._id}`, 'Track Order')}`
  ),
});
