import { Dose } from '../models/Dose.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { todayInTimeZone } from '../utils/date.js';
import { markOverdueDosesMissed, syncUserSchedule } from '../services/scheduleService.js';
import { getRemindersForDate } from '../services/statsService.js';

/** Today's schedule (also fills in any missing dose rows). */
export const todayReminders = asyncHandler(async (req, res) => {
  const today = todayInTimeZone(req.user.timezone);
  await syncUserSchedule(req.user);
  const data = await getRemindersForDate(req.user, today);
  res.json({ ...data, timezone: req.user.timezone, now: new Date() });
});

/** Pending doses in the next few hours (for the "Upcoming" widget). */
export const upcomingReminders = asyncHandler(async (req, res) => {
  const { hours, limit } = req.query;
  const now = new Date();
  const until = new Date(now.getTime() + hours * 60 * 60 * 1000);

  await markOverdueDosesMissed({ userId: req.user._id });

  const doses = await Dose.find({
    user: req.user._id,
    status: 'pending',
    scheduledFor: { $gte: now, $lte: until },
  })
    .sort({ scheduledFor: 1 })
    .limit(limit)
    .populate('medicine', 'name dosage type')
    .lean();

  res.json({ doses, now, until });
});

/**
 * Doses that are due right now.
 * The web client polls this and raises an in-app + browser notification.
 */
export const dueReminders = asyncHandler(async (req, res) => {
  const { lookbackMinutes, aheadMinutes } = req.query;
  const now = new Date();
  const from = new Date(now.getTime() - lookbackMinutes * 60_000);
  const to = new Date(now.getTime() + aheadMinutes * 60_000);

  const doses = await Dose.find({
    user: req.user._id,
    status: 'pending',
    scheduledFor: { $gte: from, $lte: to },
  })
    .sort({ scheduledFor: 1 })
    .populate('medicine', 'name dosage type')
    .lean();

  res.json({ doses, now });
});
