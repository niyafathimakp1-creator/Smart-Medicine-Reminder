import { Medicine } from '../models/Medicine.js';
import { Dose } from '../models/Dose.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { todayInTimeZone } from '../utils/date.js';
import {
  clearPendingDoses,
  syncUserSchedule,
} from '../services/scheduleService.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normaliseReminders = (reminders) =>
  reminders
    .map((reminder) => ({
      label: reminder.label,
      customLabel: reminder.label === 'custom' ? reminder.customLabel.trim() : '',
      time: reminder.time,
    }))
    .sort((a, b) => a.time.localeCompare(b.time));

export const listMedicines = asyncHandler(async (req, res) => {
  const { search, type, status, page, limit } = req.query;
  const userId = req.user._id;
  const today = todayInTimeZone(req.user.timezone);

  const filter = { user: userId };
  if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };
  if (type !== 'all') filter.type = type;
  if (status === 'active') {
    filter.isArchived = false;
    filter.startDate = { $lte: today };
    filter.endDate = { $gte: today };
  } else if (status === 'ended') {
    filter.endDate = { $lt: today };
  } else if (status === 'expired') {
    filter.expiryDate = { $ne: null, $lt: today };
  }

  const [items, total] = await Promise.all([
    Medicine.find(filter)
      .sort({ isArchived: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean({ virtuals: true }),
    Medicine.countDocuments(filter),
  ]);

  // Attach today's dose progress to each card so the list is actionable.
  const medicineIds = items.map((item) => item._id);
  const todayDoses = medicineIds.length
    ? await Dose.find({ medicine: { $in: medicineIds }, localDate: today })
        .select('medicine status scheduledFor localTime label')
        .lean()
    : [];

  const enriched = items.map((medicine) => {
    const doses = todayDoses.filter((dose) => String(dose.medicine) === String(medicine._id));
    return {
      ...medicine,
      todayDoses: doses.sort((a, b) => a.localTime.localeCompare(b.localTime)),
      todayTaken: doses.filter((dose) => dose.status === 'taken').length,
      todayMissed: doses.filter((dose) => dose.status === 'missed').length,
      isActive: !medicine.isArchived && medicine.startDate <= today && medicine.endDate >= today,
      isExpired: Boolean(medicine.expiryDate && medicine.expiryDate < today),
    };
  });

  res.json({
    medicines: enriched,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});

export const getMedicine = asyncHandler(async (req, res) => {
  const medicine = await Medicine.findOne({ _id: req.params.id, user: req.user._id });
  if (!medicine) throw ApiError.notFound('Medicine not found.');
  res.json({ medicine });
});

export const createMedicine = asyncHandler(async (req, res) => {
  const payload = { ...req.body, reminders: normaliseReminders(req.body.reminders) };

  const medicine = await Medicine.create({ ...payload, user: req.user._id });
  const { created } = await syncUserSchedule(req.user);

  res.status(201).json({
    medicine,
    message: `"${medicine.name}" added. ${created} reminder${created === 1 ? '' : 's'} scheduled.`,
  });
});

export const updateMedicine = asyncHandler(async (req, res) => {
  const medicine = await Medicine.findOne({ _id: req.params.id, user: req.user._id });
  if (!medicine) throw ApiError.notFound('Medicine not found.');

  const payload = { ...req.body, reminders: normaliseReminders(req.body.reminders) };
  Object.assign(medicine, payload);
  await medicine.save();

  // Rebuild not-yet-actioned doses from today so schedule edits take effect.
  const today = todayInTimeZone(req.user.timezone);
  await clearPendingDoses(medicine._id, today);
  await syncUserSchedule(req.user);

  res.json({ medicine, message: `"${medicine.name}" updated.` });
});

export const deleteMedicine = asyncHandler(async (req, res) => {
  const medicine = await Medicine.findOne({ _id: req.params.id, user: req.user._id });
  if (!medicine) throw ApiError.notFound('Medicine not found.');

  await Dose.deleteMany({ medicine: medicine._id, user: req.user._id });
  await medicine.deleteOne();

  res.json({ message: `"${medicine.name}" and its dose history were deleted.` });
});
