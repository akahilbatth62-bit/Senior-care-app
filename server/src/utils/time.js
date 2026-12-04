/*
 * Small date/time helpers. Dates are handled as "YYYY-MM-DD" strings and times as "HH:MM".
 * WHY strings? A booking "on 2026-12-05 at 09:00" means local time for both people;
 * storing plain strings avoids time-zone conversions changing the day.
 */

/** "09:30" -> 570 (minutes after midnight) so times can be compared with < and >. */
function toMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Day of week (0 = Sunday) for a "YYYY-MM-DD" string, independent of server time zone. */
function dayOfWeek(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

/** Today's date as "YYYY-MM-DD" in the server's local time. */
function todayString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Do the time ranges [aStart, aEnd) and [bStart, bEnd) overlap? */
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

module.exports = { toMinutes, dayOfWeek, todayString, rangesOverlap };
