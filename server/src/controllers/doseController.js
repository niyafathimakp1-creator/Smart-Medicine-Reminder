import { Dose } from '../models/Dose.js';
import { Medicine } from '../models/Medicine.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { todayInTimeZone } from '../utils/date.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const doseHistory = asyncHandler(async (req, res) => {
  const { status, from, to, medicineId, search, page, limit } = req.query;
  const userId = req.user._id;

  // History is a log of doses that have come due, so it ends today by default.
  // Future doses still live in the reminders endpoints, not the dose log.
  const until = to || todayInTimeZone(req.user.timezone || 'UTC');

  const filter = { user: userId, localDate: {} };
  if (from) filter.localDate.$gte = from;
  filter.localDate.$lte = until;

  if (search) {
    const matchingIds = await Medicine.find({
      user: userId,
      name: { $regex: escapeRegex(search), $options: 'i' },
    }).distinct('_id');
    filter.medicine = medicineId ? { $in: matchingIds.filter((id) => String(id) === medicineId) } : { $in: matchingIds };
  } else if (medicineId) {
    filter.medicine = medicineId;
  }

  // Status counts describe the whole date/search scope, even when one status
  // tab is selected — that keeps the tab counters stable.
  const summaryFilter = { ...filter };

  if (status !== 'all') filter.status = status;

  const [items, total, summaryRows] = await Promise.all([
    Dose.find(filter)
      .sort({ scheduledFor: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('medicine', 'name dosage type')
      .lean(),
    Dose.countDocuments(filter),
    Dose.aggregate([
      { $match: summaryFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const summary = { taken: 0, missed: 0, pending: 0, total: 0 };
  for (const row of summaryRows) {
    summary[row._id] = row.count;
    summary.total += row.count;
  }

  res.json({
    items,
    summary,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const updateDoseStatus = asyncHandler(async (req, res) => {
  const dose = await Dose.findOne({ _id: req.params.id, user: req.user._id });
  if (!dose) throw ApiError.notFound('Dose not found.');

  const { status } = req.body;

  if (status === 'taken') {
    dose.status = 'taken';
    dose.takenAt = new Date();
    dose.missedAt = null;
    dose.autoMissed = false;
  } else if (status === 'missed') {
    dose.status = 'missed';
    dose.missedAt = new Date();
    dose.takenAt = null;
    dose.autoMissed = false;
  } else {
    dose.status = 'pending';
    dose.takenAt = null;
    dose.missedAt = null;
    dose.autoMissed = false;
  }

  await dose.save();
  await dose.populate('medicine', 'name dosage type');

  const messages = {
    taken: 'Dose marked as taken. Nice work!',
    missed: 'Dose marked as missed.',
    pending: 'Dose reset to pending.',
  };

  res.json({ dose, message: messages[status] });
});

/** Delete a single historical dose row (undo an accidental entry). */
export const deleteDose = asyncHandler(async (req, res) => {
  const result = await Dose.deleteOne({ _id: req.params.id, user: req.user._id });
  if (result.deletedCount === 0) throw ApiError.notFound('Dose not found.');
  res.json({ message: 'Dose record deleted.' });
});
