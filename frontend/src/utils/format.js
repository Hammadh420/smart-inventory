const CURRENCY = import.meta.env.VITE_CURRENCY || 'PKR';

const moneyFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 2,
});

export const formatPrice = (n) => moneyFmt.format(Number(n || 0));

export const formatDate = (d, withTime = false) =>
  d
    ? new Date(d).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    : '-';

export const orderCode = (id) => `#${String(id || '').slice(-8).toUpperCase()}`;

export const getErrorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message ||
  (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the API running?' : err?.message) ||
  fallback;

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
