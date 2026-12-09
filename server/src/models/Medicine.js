import mongoose from 'mongoose';
import { DATE_PATTERN, TIME_PATTERN } from '../utils/date.js';

export const MEDICINE_TYPES = ['tablet', 'capsule', 'syrup', 'drops', 'injection', 'inhaler', 'ointment', 'other'];
export const REMINDER_LABELS = ['morning', 'afternoon', 'night', 'custom'];

const reminderSchema = new mongoose.Schema(
  {
    label: { type: String, enum: REMINDER_LABELS, default: 'custom' },
    customLabel: { type: String, trim: true, maxlength: 30, default: '' },
    time: {
      type: String,
      required: true,
      validate: { validator: (v) => TIME_PATTERN.test(v), message: 'Time must use HH:mm' },
    },
  },
  { _id: false },
);

const medicineSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Medicine name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    dosage: {
      type: String,
      required: [true, 'Dosage is required'],
      trim: true,
      maxlength: 60,
    },
    type: { type: String, enum: MEDICINE_TYPES, default: 'tablet' },
    startDate: {
      type: String,
      required: true,
      validate: { validator: (v) => DATE_PATTERN.test(v), message: 'Start date must be YYYY-MM-DD' },
    },
    endDate: {
      type: String,
      required: true,
      validate: { validator: (v) => DATE_PATTERN.test(v), message: 'End date must be YYYY-MM-DD' },
    },
    expiryDate: {
      type: String,
      default: null,
      validate: {
        validator: (v) => v === null || v === '' || DATE_PATTERN.test(v),
        message: 'Expiry date must be YYYY-MM-DD',
      },
    },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
    reminders: {
      type: [reminderSchema],
      validate: {
        validator: (list) => Array.isArray(list) && list.length >= 1 && list.length <= 8,
        message: 'Add between 1 and 8 reminder times',
      },
    },
    isArchived: { type: Boolean, default: false },
    expiryWarnedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

medicineSchema.index({ user: 1, endDate: 1 });
medicineSchema.index({ user: 1, name: 1 });

medicineSchema.virtual('isActiveToday').get(function isActiveToday() {
  const today = new Date().toISOString().slice(0, 10);
  return !this.isArchived && this.startDate <= today && this.endDate >= today;
});

medicineSchema.set('toJSON', { virtuals: true });
medicineSchema.set('toObject', { virtuals: true });

export const Medicine = mongoose.model('Medicine', medicineSchema);
