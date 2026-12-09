import { z } from 'zod';
import { DATE_PATTERN, TIME_PATTERN, isValidDateString, isValidTimeZone } from '../utils/date.js';
import { MEDICINE_TYPES, REMINDER_LABELS } from '../models/Medicine.js';
import { DOSE_STATUSES } from '../models/Dose.js';

const dateString = z
  .string()
  .trim()
  .refine(isValidDateString, { message: 'Use a valid date (YYYY-MM-DD)' });

const timeString = z
  .string()
  .trim()
  .regex(TIME_PATTERN, { message: 'Use a valid time (HH:mm)' });

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, { message: 'Invalid id' });

const timezone = z
  .string()
  .trim()
  .max(64)
  .refine(isValidTimeZone, { message: 'Unknown timezone' });

/* ------------------------------- auth ---------------------------------- */

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name is too long'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  timezone: timezone.optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(72),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60).optional(),
    timezone: timezone.optional(),
    notificationsEnabled: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(72),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(72)
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

/* ----------------------------- medicines ------------------------------- */

const reminderSchema = z
  .object({
    label: z.enum(REMINDER_LABELS).default('custom'),
    customLabel: z.string().trim().max(30).optional().default(''),
    time: timeString,
  })
  .strict();

const medicineBaseSchema = z
  .object({
    name: z.string().trim().min(2, 'Medicine name must be at least 2 characters').max(80, 'Medicine name is too long'),
    dosage: z.string().trim().min(1, 'Dosage is required').max(60, 'Dosage is too long'),
    type: z.enum(MEDICINE_TYPES, { message: 'Choose a valid medicine type' }),
    startDate: dateString,
    endDate: dateString,
    expiryDate: z
      .union([dateString, z.literal(''), z.null()])
      .optional()
      .transform((value) => (value === '' || value === undefined ? null : value)),
    notes: z.string().trim().max(300, 'Notes must be 300 characters or fewer').optional().default(''),
    reminders: z
      .array(reminderSchema)
      .min(1, 'Add at least one reminder time')
      .max(8, 'You can add up to 8 reminder times'),
  })
  .strict(false);

function refineMedicine(schema) {
  return schema.superRefine((data, ctx) => {
    if (data.endDate < data.startDate) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date cannot be before the start date' });
    }
    if (data.expiryDate && data.expiryDate < data.startDate) {
      ctx.addIssue({ code: 'custom', path: ['expiryDate'], message: 'Expiry date cannot be before the start date' });
    }
    const seen = new Set();
    data.reminders?.forEach((reminder, index) => {
      if (seen.has(reminder.time)) {
        ctx.addIssue({ code: 'custom', path: ['reminders', index, 'time'], message: 'Duplicate reminder time' });
      }
      seen.add(reminder.time);
      if (reminder.label === 'custom' && !reminder.customLabel) {
        ctx.addIssue({ code: 'custom', path: ['reminders', index, 'customLabel'], message: 'Name this custom reminder' });
      }
    });
  });
}

export const medicineCreateSchema = refineMedicine(medicineBaseSchema);
export const medicineUpdateSchema = refineMedicine(medicineBaseSchema);

export const medicineQuerySchema = z.object({
  search: z.string().trim().max(80).optional().default(''),
  type: z.enum([...MEDICINE_TYPES, 'all']).optional().default('all'),
  status: z.enum(['all', 'active', 'ended', 'expired']).optional().default('all'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(30),
});

/* -------------------------------- doses -------------------------------- */

export const doseStatusSchema = z.object({
  status: z.enum(DOSE_STATUSES, { message: 'Status must be pending, taken or missed' }),
});

export const doseHistoryQuerySchema = z.object({
  status: z.enum([...DOSE_STATUSES, 'all']).optional().default('all'),
  from: dateString.optional(),
  to: dateString.optional(),
  medicineId: objectId.optional(),
  search: z.string().trim().max(80).optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const dueRemindersQuerySchema = z.object({
  lookbackMinutes: z.coerce.number().int().min(0).max(720).optional().default(30),
  aheadMinutes: z.coerce.number().int().min(0).max(720).optional().default(2),
});

export const upcomingQuerySchema = z.object({
  hours: z.coerce.number().int().min(1).max(168).optional().default(24),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const dateRangeQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).optional().default(7),
});

/* -------------------------------- push --------------------------------- */

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url('Invalid push endpoint').max(500),
  keys: z.object({
    p256dh: z.string().min(1).max(300),
    auth: z.string().min(1).max(100),
  }),
  expirationTime: z.number().nullable().optional().default(null),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z.string().url('Invalid push endpoint').max(500),
});

export { DATE_PATTERN, objectId };
