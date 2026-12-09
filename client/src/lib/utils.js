export const cn = (...values) => values.filter(Boolean).join(' ');

/** Build a Date from a "YYYY-MM-DD" string without timezone drift. */
export function parseDateString(value) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function todayISO(timeZone) {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const part = (type) => parts.find((item) => item.type === type)?.value;
      const year = part('year');
      const month = part('month');
      const day = part('day');
      if (year && month && day) return `${year}-${month}-${day}`;
    } catch {
      // Fall back to the browser's local date below.
    }
  }
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function addDaysISO(isoDate, days) {
  const date = parseDateString(isoDate);
  if (!date) return isoDate;
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatDate(value, options = {}) {
  const date = typeof value === 'string' && value.length === 10 ? parseDateString(value) : new Date(value);
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

export function formatDateShort(value) {
  const date = typeof value === 'string' && value.length === 10 ? parseDateString(value) : new Date(value);
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function formatWeekday(value) {
  const date = typeof value === 'string' && value.length === 10 ? parseDateString(value) : new Date(value);
  if (!date || Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}

export function formatTodayLong(timeZone) {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(timeZone ? { timeZone } : {}),
  });
}

export function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** "08:00" -> "8:00 AM" */
export function formatTime(value) {
  if (!value || !value.includes(':')) return value || '';
  const [hourString, minute] = value.split(':');
  const hour = Number(hourString);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${suffix}`;
}

export function daysUntil(dateString, timeZone) {
  if (!dateString) return null;
  const target = parseDateString(dateString);
  if (!target) return null;
  const today = parseDateString(todayISO(timeZone));
  return Math.round((target - today) / 86_400_000);
}

export function relativeDayLabel(dateString) {
  const diff = daysUntil(dateString);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return formatDate(dateString);
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function timeAgo(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

export function minutesUntil(time) {
  if (!time) return null;
  const [hour, minute] = time.split(':').map(Number);
  const now = new Date();
  const target = new Date(now);
  target.setHours(hour, minute, 0, 0);
  return Math.round((target - now) / 60_000);
}

export function validateMedicine(values) {
  const errors = {};
  const name = values.name?.trim() ?? '';
  if (!name) errors.name = 'Medicine name is required.';
  else if (name.length < 2) errors.name = 'Use at least 2 characters.';

  if (!values.dosage?.trim()) errors.dosage = 'Dosage is required.';
  if (!values.type) errors.type = 'Select a medicine type.';
  if (!values.startDate) errors.startDate = 'Choose a start date.';
  if (!values.endDate) errors.endDate = 'Choose an end date.';
  else if (values.startDate && values.endDate < values.startDate) {
    errors.endDate = 'End date must be on or after the start date.';
  }
  if (values.expiryDate && values.startDate && values.expiryDate < values.startDate) {
    errors.expiryDate = 'Expiry date cannot be before the start date.';
  }
  if (!values.reminders?.length) errors.reminders = 'Add at least one reminder time.';

  const seen = new Set();
  values.reminders?.forEach((reminder, index) => {
    if (!reminder.time) errors[`reminders.${index}.time`] = 'Choose a time.';
    if (seen.has(reminder.time)) errors[`reminders.${index}.time`] = 'This time is already added.';
    seen.add(reminder.time);
    if (reminder.label === 'custom' && !reminder.customLabel?.trim()) {
      errors[`reminders.${index}.customLabel`] = 'Name this reminder.';
    }
  });

  return errors;
}

export function validatePassword(password) {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(password)) return 'Include at least one letter.';
  if (!/[0-9]/.test(password)) return 'Include at least one number.';
  return null;
}

export function validateEmail(email) {
  if (!email?.trim()) return 'Email is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return 'Enter a valid email address.';
  return null;
}
