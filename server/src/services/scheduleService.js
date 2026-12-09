import { Dose } from '../models/Dose.js';
import { Medicine } from '../models/Medicine.js';
import { addDays, getLocalDateString, todayInTimeZone, zonedToUtc } from '../utils/date.js';

/** How many days ahead we materialise dose rows (today + 6). */
export const GENERATION_DAYS = 7;
/** How many days back we fill in (so history has no holes after downtime). */
export const BACKFILL_DAYS = 7;
/** Pending doses become "missed" this long after their scheduled time. */
export const MISSED_GRACE_MINUTES = 120;

const labelFor = (reminder) => {
  if (reminder.label === 'custom') return reminder.customLabel || 'Custom';
  return reminder.label.charAt(0).toUpperCase() + reminder.label.slice(1);
};

/** Build (but do not save) the dose documents for a medicine inside a date range. */
export function buildDoseDocs(medicine, user, fromDate, toDate) {
  const start = medicine.startDate > fromDate ? medicine.startDate : fromDate;
  const end = medicine.endDate < toDate ? medicine.endDate : toDate;
  if (start > end) return [];

  const timezone = user.timezone || 'UTC';
  const docs = [];
  for (let date = start; date <= end; date = addDays(date, 1)) {
    for (const reminder of medicine.reminders) {
      docs.push({
        user: user._id ?? user.id,
        medicine: medicine._id,
        scheduledFor: zonedToUtc(date, reminder.time, timezone),
        localDate: date,
        localTime: reminder.time,
        label: labelFor(reminder),
      });
    }
  }
  return docs;
}

/**
 * Create any missing dose rows for one user between two local dates.
 * Existing doses (and their taken/missed status) are never overwritten.
 */
export async function ensureDosesForUser(user, fromDate, toDate) {
  const timezone = user.timezone || 'UTC';
  const today = todayInTimeZone(timezone);
  const from = fromDate || today;
  const to = toDate || addDays(today, GENERATION_DAYS - 1);

  const medicines = await Medicine.find({
    user: user._id ?? user.id,
    isArchived: false,
    startDate: { $lte: to },
    endDate: { $gte: from },
  });

  const docs = medicines.flatMap((medicine) => {
    // Never invent doses from before the medicine was added. This keeps a
    // newly added course from appearing as a week of missed doses, while still
    // back-filling days that were skipped while the server was down.
    const createdLocal = getLocalDateString(medicine.createdAt || new Date(), timezone);
    const rangeStart = from > createdLocal ? from : createdLocal;
    const createdAt = medicine.createdAt || new Date();
    return buildDoseDocs(medicine, user, rangeStart, to).filter(
      // On the day it was added, don't create reminders whose time already
      // passed - they would be auto-marked missed immediately.
      (dose) => dose.scheduledFor >= createdAt,
    );
  });
  if (docs.length === 0) return 0;

  const operations = docs.map((dose) => ({
    updateOne: {
      filter: { medicine: dose.medicine, scheduledFor: dose.scheduledFor },
      update: { $setOnInsert: dose },
      upsert: true,
    },
  }));

  const result = await Dose.bulkWrite(operations, { ordered: false });
  return result.upsertedCount ?? 0;
}

/**
 * Keep a user's schedule in sync: fill a small window around today and flip
 * overdue pending doses to missed.
 */
export async function syncUserSchedule(user, { backfill = true } = {}) {
  const timezone = user.timezone || 'UTC';
  const today = todayInTimeZone(timezone);
  const from = backfill ? addDays(today, -BACKFILL_DAYS) : today;
  const to = addDays(today, GENERATION_DAYS - 1);
  const created = await ensureDosesForUser(user, from, to);
  const missed = await markOverdueDosesMissed({ userId: user._id ?? user.id });
  return { created, missed };
}

/** Mark pending doses whose scheduled time has passed as missed. */
export async function markOverdueDosesMissed({ userId, graceMinutes = MISSED_GRACE_MINUTES } = {}) {
  const cutoff = new Date(Date.now() - graceMinutes * 60_000);
  const filter = { status: 'pending', scheduledFor: { $lt: cutoff } };
  if (userId) filter.user = userId;
  const result = await Dose.updateMany(filter, {
    $set: { status: 'missed', missedAt: new Date(), autoMissed: true },
  });
  return result.modifiedCount ?? 0;
}

/** Remove not-yet-actioned doses so an edited medicine can regenerate them. */
export async function clearPendingDoses(medicineId, fromDate) {
  const filter = { medicine: medicineId, status: 'pending' };
  if (fromDate) filter.localDate = { $gte: fromDate };
  const result = await Dose.deleteMany(filter);
  return result.deletedCount ?? 0;
}

/** Sync every user with an active medicine (used by the daytime cron). */
export async function syncAllUsers() {
  const { User } = await import('../models/User.js');
  const users = await User.find({}, '_id name email timezone').lean();
  let created = 0;
  let missed = 0;
  for (const user of users) {
    try {
      const result = await syncUserSchedule(user);
      created += result.created;
      missed += result.missed;
    } catch (error) {
      console.error(`⚠️  Schedule sync failed for ${user.email}:`, error.message);
    }
  }
  return { users: users.length, created, missed };
}
