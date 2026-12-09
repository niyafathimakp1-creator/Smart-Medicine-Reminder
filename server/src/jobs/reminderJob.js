import cron from 'node-cron';
import { Dose } from '../models/Dose.js';
import { Medicine } from '../models/Medicine.js';
import { isTest } from '../config/env.js';
import { addDays, diffInDays, todayInTimeZone } from '../utils/date.js';
import { markOverdueDosesMissed, syncAllUsers } from '../services/scheduleService.js';
import { isPushEnabled, sendPushToUser } from '../services/pushService.js';

const log = (message) => console.log(`[reminders] ${message}`);

/**
 * Push notifications for doses becoming due. Runs every minute, with a small
 * lookback/dedupe guard so a restart cannot spam the same dose twice.
 */
export async function sendDuePushNotifications() {
  if (!isPushEnabled()) return 0;

  const now = new Date();
  const from = new Date(now.getTime() - 2 * 60_000);
  const to = new Date(now.getTime() + 60_000);

  const doses = await Dose.find({
    status: 'pending',
    pushSentAt: null,
    scheduledFor: { $gte: from, $lte: to },
  })
    .populate('medicine', 'name dosage')
    .populate('user', 'name email timezone notificationsEnabled');

  let sent = 0;
  for (const dose of doses) {
    try {
      // Mark as handled even when notifications are off / the medicine was
      // deleted, so the same row is never processed twice.
      if (dose.user?.notificationsEnabled && dose.medicine) {
        const result = await sendPushToUser(dose.user._id, {
          title: `Time for ${dose.medicine.name}`,
          body: `${dose.medicine.dosage} · ${dose.label} dose scheduled for ${dose.localTime}`,
          url: '/app/reminders',
          tag: `dose-${dose._id}`,
          data: { type: 'dose', doseId: String(dose._id) },
        });
        sent += result.sent;
      }
    } catch (error) {
      console.error('Failed to push dose reminder:', error.message);
    }
    await Dose.updateOne({ _id: dose._id }, { $set: { pushSentAt: new Date() } });
  }

  if (doses.length) log(`processed ${doses.length} due dose(s), ${sent} push(es) delivered`);
  return doses.length;
}

/**
 * Warn users when a medicine is about to expire. Runs every 6 hours and only
 * notifies about each medicine once per week.
 */
export async function sendExpiryWarnings() {
  if (!isPushEnabled()) return 0;
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const medicines = await Medicine.find({
    isArchived: false,
    expiryDate: { $ne: null },
    $or: [{ expiryWarnedAt: null }, { expiryWarnedAt: { $lt: weekAgo } }],
  }).populate('user', 'name email timezone notificationsEnabled');

  let notified = 0;
  for (const medicine of medicines) {
    if (!medicine.user) continue;
    const today = todayInTimeZone(medicine.user.timezone);
    const daysLeft = diffInDays(today, medicine.expiryDate);
    // Warn from 7 days before until 1 day after expiry.
    if (daysLeft > 7 || daysLeft < -1) continue;
    if (!medicine.user.notificationsEnabled) continue;

    const body =
      daysLeft < 0
        ? `${medicine.name} expired ${Math.abs(daysLeft)} day(s) ago. Please dispose of it safely.`
        : daysLeft === 0
          ? `${medicine.name} expires today.`
          : `${medicine.name} expires in ${daysLeft} day(s).`;

    try {
      const result = await sendPushToUser(medicine.user._id, {
        title: 'Medicine expiry reminder',
        body,
        url: '/app/medicines',
        tag: `expiry-${medicine._id}`,
        data: { type: 'expiry', medicineId: String(medicine._id) },
      });
      notified += result.sent;
      await Medicine.updateOne({ _id: medicine._id }, { $set: { expiryWarnedAt: new Date() } });
    } catch (error) {
      console.error('Failed to push expiry reminder:', error.message);
    }
  }
  if (notified) log(`sent ${notified} expiry warning(s)`);
  return notified;
}

let started = false;

/** Start all background jobs. No-op in the test environment. */
export function startScheduler() {
  if (started || isTest) return;
  started = true;

  cron.schedule('* * * * *', () => {
    sendDuePushNotifications().catch((error) => console.error('Dose push job failed:', error.message));
  });

  cron.schedule('*/10 * * * *', async () => {
    try {
      const result = await syncAllUsers();
      const missed = await markOverdueDosesMissed();
      if (result.created || missed) log(`sync: +${result.created} doses, ${missed} auto-missed`);
    } catch (error) {
      console.error('Schedule sync job failed:', error.message);
    }
  });

  cron.schedule('0 */6 * * *', () => {
    sendExpiryWarnings().catch((error) => console.error('Expiry job failed:', error.message));
  });

  log('scheduler started (push every minute, sync every 10 minutes, expiry every 6 hours)');
}

/** One-off maintenance used at boot and in tests. */
export async function runMaintenanceOnce() {
  const result = await syncAllUsers();
  const missed = await markOverdueDosesMissed();
  return { ...result, missed };
}

export { cron };
