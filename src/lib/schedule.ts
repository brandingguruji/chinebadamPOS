/**
 * Evaluates daily store opening/closing schedule in Asia/Kolkata (IST).
 * Handles both normal daytime schedules (e.g. 11:00 -> 22:00)
 * and overnight schedules (e.g. 18:00 -> 02:00).
 */
export function parseTimeToMinutes(timeStr?: string): number | null {
  const match = String(timeStr ?? '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function getCurrentISTMinutes(now = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return h * 60 + m;
}

export function formatTime12Hour(timeStr?: string): string {
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null) return timeStr || '';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function isWithinSchedule(
  openTime?: string,
  closeTime?: string,
  now = new Date()
): boolean {
  const openMins = parseTimeToMinutes(openTime);
  const closeMins = parseTimeToMinutes(closeTime);
  if (openMins === null || closeMins === null || openMins === closeMins) {
    return true;
  }
  const nowMins = getCurrentISTMinutes(now);
  if (openMins < closeMins) {
    // Normal daytime schedule (e.g. 11:00 to 22:00)
    return nowMins >= openMins && nowMins < closeMins;
  }
  // Overnight schedule (e.g. 18:00 to 02:00)
  return nowMins >= openMins || nowMins < closeMins;
}
