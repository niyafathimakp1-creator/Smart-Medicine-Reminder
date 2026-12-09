import { Dose } from '../models/Dose.js';
import { Medicine } from '../models/Medicine.js';
import { addDays, diffInDays, todayInTimeZone } from '../utils/date.js';

const EXPIRY_WINDOW_DAYS = 30;

/** Dashboard counters, weekly adherence and expiry warnings. */
export async function getDashboardStats(user) {
  const today = todayInTimeZone(user.timezone);
  const weekStart = addDays(today, -6);
  const userId = user._id;

  const [activeMedicines, expiring, doses, weekDoses] = await Promise.all([
    Medicine.countDocuments({
      user: userId,
      isArchived: false,
      startDate: { $lte: today },
      endDate: { $gte: today },
    }),
    Medicine.find({
      user: userId,
      isArchived: false,
      expiryDate: { $ne: null, $lte: addDays(today, EXPIRY_WINDOW_DAYS) },
    })
      .sort({ expiryDate: 1 })
      .limit(6)
      .select('name dosage type expiryDate startDate endDate')
      .lean(),
    Dose.find({ user: userId, localDate: today })
      .sort({ scheduledFor: 1 })
      .populate('medicine', 'name dosage type')
      .lean(),
    Dose.find({ user: userId, localDate: { $gte: weekStart, $lte: today } })
      .select('localDate status')
      .lean(),
  ]);

  const todayTaken = doses.filter((dose) => dose.status === 'taken').length;
  const todayMissed = doses.filter((dose) => dose.status === 'missed').length;
  const todayPending = doses.filter((dose) => dose.status === 'pending').length;

  const upcoming = await Dose.find({
    user: userId,
    status: 'pending',
    scheduledFor: { $gte: new Date() },
  })
    .sort({ scheduledFor: 1 })
    .limit(5)
    .populate('medicine', 'name dosage type')
    .lean();

  const weekly = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    const dayDoses = weekDoses.filter((dose) => dose.localDate === date);
    weekly.push({
      date,
      total: dayDoses.length,
      taken: dayDoses.filter((dose) => dose.status === 'taken').length,
      missed: dayDoses.filter((dose) => dose.status === 'missed').length,
    });
  }

  const settled = weekly.reduce((sum, day) => sum + day.taken + day.missed, 0);
  const takenInWeek = weekly.reduce((sum, day) => sum + day.taken, 0);
  const adherenceRate = settled === 0 ? null : Math.round((takenInWeek / settled) * 100);

  const expiringSoon = expiring
    .filter((medicine) => medicine.expiryDate >= today)
    .map((medicine) => ({ ...medicine, daysLeft: diffInDays(today, medicine.expiryDate) }));

  const expired = expiring
    .filter((medicine) => medicine.expiryDate < today)
    .map((medicine) => ({ ...medicine, daysAgo: diffInDays(medicine.expiryDate, today) }));

  return {
    today,
    totalMedicines: activeMedicines,
    todayReminders: doses.length,
    completedDoses: todayTaken,
    missedDoses: todayMissed,
    pendingDoses: todayPending,
    adherenceRate,
    todaySchedule: doses,
    upcoming,
    weekly,
    expiringSoon,
    expired,
  };
}

/** Dose list for a single local day, with a small progress summary. */
export async function getRemindersForDate(user, date) {
  const doses = await Dose.find({ user: user._id, localDate: date })
    .sort({ scheduledFor: 1 })
    .populate('medicine', 'name dosage type expiryDate startDate endDate')
    .lean();

  const summary = {
    total: doses.length,
    taken: doses.filter((dose) => dose.status === 'taken').length,
    missed: doses.filter((dose) => dose.status === 'missed').length,
    pending: doses.filter((dose) => dose.status === 'pending').length,
  };

  return { date, doses, summary };
}
