/**
 * Timezone-safe date helpers.
 *
 * Medicine schedules are stored as local calendar dates ("YYYY-MM-DD") and
 * local wall-clock times ("HH:mm") plus the user's IANA timezone. A "dose"
 * stores the exact UTC instant it is due, so cron jobs and clients agree on
 * when a reminder fires, regardless of where the server runs.
 */

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isValidTimeString(value) {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

export function isValidTimeZone(timeZone) {
  if (!timeZone || typeof timeZone !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

const formatterCache = new Map();

function getFormatter(timeZone) {
  if (!formatterCache.has(timeZone)) {
    formatterCache.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }),
    );
  }
  return formatterCache.get(timeZone);
}

/** Wall-clock parts of an instant in a given IANA timezone. */
export function getZonedParts(date, timeZone = 'UTC') {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = getFormatter(safeZone).formatToParts(new Date(date));
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour % 24,
    minute: map.minute,
    second: map.second,
  };
}

const pad = (value) => String(value).padStart(2, '0');

/** "YYYY-MM-DD" for an instant in a timezone. */
export function getLocalDateString(date = new Date(), timeZone = 'UTC') {
  const p = getZonedParts(date, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "HH:mm" for an instant in a timezone. */
export function getLocalTimeString(date = new Date(), timeZone = 'UTC') {
  const p = getZonedParts(date, timeZone);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

function offsetMs(date, timeZone) {
  const p = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Convert a wall-clock date + time in a timezone to the matching UTC instant.
 * Handles daylight-saving transitions with a second offset pass.
 */
export function zonedToUtc(dateString, timeString, timeZone = 'UTC') {
  if (!isValidDateString(dateString)) throw new Error(`Invalid date: ${dateString}`);
  if (!isValidTimeString(timeString)) throw new Error(`Invalid time: ${timeString}`);
  const [year, month, day] = dateString.split('-').map(Number);
  const [hour, minute] = timeString.split(':').map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const firstOffset = offsetMs(new Date(utcGuess), safeZone);
  let timestamp = utcGuess - firstOffset;
  const secondOffset = offsetMs(new Date(timestamp), safeZone);
  if (secondOffset !== firstOffset) timestamp = utcGuess - secondOffset;
  return new Date(timestamp);
}

/** Add (or subtract) whole days to a calendar date string. */
export function addDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Whole days between two calendar dates (to - from). */
export function diffInDays(fromDateString, toDateString) {
  const [fy, fm, fd] = fromDateString.split('-').map(Number);
  const [ty, tm, td] = toDateString.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

export function todayInTimeZone(timeZone = 'UTC') {
  return getLocalDateString(new Date(), timeZone);
}

export function timeToMinutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

/** "08:00" -> "8:00 AM" (used in logs and emails). */
export function formatTimeLabel(time) {
  if (!isValidTimeString(time)) return time;
  const [hour, minute] = time.split(':').map(Number);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${pad(minute)} ${suffix}`;
}

/** Stable id for a reminder slot; times are unique per medicine. */
export function slotKey(time) {
  return `t${time.replace(':', '')}`;
}
