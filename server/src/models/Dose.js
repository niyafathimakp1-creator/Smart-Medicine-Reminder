import mongoose from 'mongoose';
import { DATE_PATTERN, TIME_PATTERN } from '../utils/date.js';

export const DOSE_STATUSES = ['pending', 'taken', 'missed'];

const doseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
      index: true,
    },
    // Exact UTC instant the dose is due.
    scheduledFor: { type: Date, required: true, index: true },
    // Local calendar date & wall-clock time in the user's timezone.
    localDate: {
      type: String,
      required: true,
      validate: { validator: (v) => DATE_PATTERN.test(v), message: 'Invalid local date' },
    },
    localTime: {
      type: String,
      required: true,
      validate: { validator: (v) => TIME_PATTERN.test(v), message: 'Invalid local time' },
    },
    label: { type: String, default: 'custom' },
    status: { type: String, enum: DOSE_STATUSES, default: 'pending' },
    takenAt: { type: Date, default: null },
    missedAt: { type: Date, default: null },
    // true when the system auto-marked the dose as missed after the grace window
    autoMissed: { type: Boolean, default: false },
    pushSentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// One dose per medicine per exact scheduled instant.
doseSchema.index({ medicine: 1, scheduledFor: 1 }, { unique: true });
doseSchema.index({ user: 1, localDate: 1 });
doseSchema.index({ user: 1, status: 1, scheduledFor: -1 });
doseSchema.index({ status: 1, scheduledFor: 1 });

doseSchema.set('toJSON', { virtuals: true });

export const Dose = mongoose.model('Dose', doseSchema);
