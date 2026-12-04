// Display helpers: friendly, unambiguous dates and times for older readers
// (e.g. "Tuesday, December 8" and "2:30 PM" instead of "12/08" and "14:30").

export const SERVICE_LABELS = {
  companionship: 'Companionship',
  'personal-care': 'Personal care',
  'household-help': 'Household help',
  'medical-assistance': 'Medical assistance',
  transportation: 'Transportation',
};
export const SERVICES = Object.keys(SERVICE_LABELS);

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** "YYYY-MM-DD" for the browser's local today (the senior's own calendar day). */
export function localDateString(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** "14:30" -> "2:30 PM" */
export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** "2026-12-08" -> "Tuesday, December 8, 2026" (parsed as a local date, not UTC). */
export function formatDate(yyyyMmDd, opts = {}) {
  if (!yyyyMmDd) return '';
  const [y, m, d] = yyyyMmDd.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    ...opts,
  });
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-CA', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const formatMoney = (n) => `$${Number(n).toFixed(2).replace(/\.00$/, '')}`;

export const REPORT_REASONS = {
  harassment: 'Harassment or abusive language',
  'no-show': 'Did not show up / very late',
  'unsafe-behaviour': 'Unsafe behaviour',
  'fraud-or-scam': 'Fraud, scam or asking for money',
  'inappropriate-content': 'Inappropriate profile content',
  other: 'Something else',
};
