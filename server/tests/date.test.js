import './setup.js';
import { describe, it } from 'node:test';
import { expect } from './expect.js';
import {
  addDays,
  diffInDays,
  formatTimeLabel,
  getLocalDateString,
  getLocalTimeString,
  isValidDateString,
  isValidTimeZone,
  todayInTimeZone,
  zonedToUtc,
} from '../src/utils/date.js';

describe('date utilities', () => {
  it('converts a wall-clock time in a timezone to the right UTC instant', () => {
    // India is UTC+5:30 all year, so 08:00 local is 02:30 UTC.
    const instant = zonedToUtc('2026-01-15', '08:00', 'Asia/Kolkata');
    expect(instant.toISOString()).toBe('2026-01-15T02:30:00.000Z');
    expect(getLocalTimeString(instant, 'Asia/Kolkata')).toBe('08:00');
    expect(getLocalDateString(instant, 'Asia/Kolkata')).toBe('2026-01-15');
  });

  it('handles daylight-saving boundaries correctly', () => {
    // New York springs forward on 8 March 2026: 09:00 local is 13:00 UTC (EDT).
    const summer = zonedToUtc('2026-03-08', '09:00', 'America/New_York');
    expect(getLocalTimeString(summer, 'America/New_York')).toBe('09:00');
    expect(summer.toISOString()).toBe('2026-03-08T13:00:00.000Z');

    // And falls back on 1 November 2026: 09:00 local is 14:00 UTC (EST).
    const winter = zonedToUtc('2026-11-01', '09:00', 'America/New_York');
    expect(winter.toISOString()).toBe('2026-11-01T14:00:00.000Z');
  });

  it('round-trips dates across midnight and month ends', () => {
    const instant = zonedToUtc('2026-12-31', '23:45', 'Europe/London');
    expect(getLocalDateString(instant, 'Europe/London')).toBe('2026-12-31');
    expect(getLocalTimeString(instant, 'Europe/London')).toBe('23:45');
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(diffInDays('2026-01-01', '2026-01-31')).toBe(30);
  });

  it('validates dates, times and timezones', () => {
    expect(isValidDateString('2026-02-28')).toBe(true);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-2-8')).toBe(false);
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    expect(todayInTimeZone('UTC')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(formatTimeLabel('21:05')).toBe('9:05 PM');
    expect(formatTimeLabel('00:00')).toBe('12:00 AM');
  });
});
