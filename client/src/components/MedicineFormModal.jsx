import { useEffect, useState } from 'react';
import { CalendarDays, Clock, Info, Moon, Plus, Sun, Sunrise, Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input, Select, Textarea } from './Form';
import { MedicineTypeIcon } from './MedicineTypeIcon';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { MEDICINE_TYPES, REMINDER_PRESETS, TYPE_LABELS } from '../lib/constants';
import {
  addDaysISO,
  cn,
  formatTime,
  todayISO,
  validateMedicine,
} from '../lib/utils';

const PRESET_ICONS = { morning: Sunrise, afternoon: Sun, night: Moon };

const sortByTime = (list) => [...list].sort((a, b) => a.time.localeCompare(b.time));

const emptyForm = (timeZone) => ({
  name: '',
  dosage: '',
  type: 'tablet',
  startDate: todayISO(timeZone),
  endDate: addDaysISO(todayISO(timeZone), 29),
  expiryDate: '',
  notes: '',
  reminders: [{ label: 'morning', customLabel: '', time: '08:00' }],
});

export function MedicineFormModal({ open, onClose, medicine, onSaved }) {
  const { user } = useAuth();
  const toast = useToast();
  const isEdit = Boolean(medicine?._id);

  const [form, setForm] = useState(() => emptyForm(user?.timezone));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [customTime, setCustomTime] = useState('12:00');
  const [customLabel, setCustomLabel] = useState('');

  useEffect(() => {
    if (!open) return;
    if (medicine) {
      setForm({
        name: medicine.name || '',
        dosage: medicine.dosage || '',
        type: medicine.type || 'tablet',
        startDate: medicine.startDate || todayISO(user?.timezone),
        endDate: medicine.endDate || addDaysISO(todayISO(user?.timezone), 29),
        expiryDate: medicine.expiryDate || '',
        notes: medicine.notes || '',
        reminders:
          medicine.reminders?.length > 0
            ? medicine.reminders.map((reminder) => ({
                label: reminder.label || 'custom',
                customLabel: reminder.customLabel || '',
                time: reminder.time,
              }))
            : emptyForm(user?.timezone).reminders,
      });
    } else {
      setForm(emptyForm(user?.timezone));
    }
    setErrors({});
    setCustomTime('12:00');
    setCustomLabel('');
  }, [open, medicine, user?.timezone]);

  const update = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const clearReminderErrors = (previous) =>
    Object.fromEntries(Object.entries(previous).filter(([key]) => !key.startsWith('reminders')));

  const togglePreset = (preset) => {
    const exists = form.reminders.some((reminder) => reminder.label === preset.label && reminder.time === preset.time);
    if (!exists && form.reminders.some((reminder) => reminder.time === preset.time)) {
      toast.warning('Time already added', `${formatTime(preset.time)} is already on the schedule.`);
      return;
    }
    setForm((previous) => ({
      ...previous,
      reminders: exists
        ? previous.reminders.filter((reminder) => !(reminder.label === preset.label && reminder.time === preset.time))
        : sortByTime([...previous.reminders, { label: preset.label, customLabel: '', time: preset.time }]),
    }));
    setErrors(clearReminderErrors);
  };

  const addCustomReminder = () => {
    if (!customTime) return;
    if (!customLabel.trim()) {
      setErrors((previous) => ({ ...previous, reminders: 'Give the custom reminder a name (for example "After gym").' }));
      return;
    }
    if (form.reminders.some((reminder) => reminder.time === customTime)) {
      setErrors((previous) => ({ ...previous, reminders: 'That time is already on the schedule.' }));
      return;
    }
    setForm((previous) => ({
      ...previous,
      reminders: sortByTime([
        ...previous.reminders,
        { label: 'custom', customLabel: customLabel.trim(), time: customTime },
      ]),
    }));
    setCustomLabel('');
    setErrors(clearReminderErrors);
  };

  const removeReminder = (index) => {
    setForm((previous) => ({
      ...previous,
      reminders: previous.reminders.filter((_, reminderIndex) => reminderIndex !== index),
    }));
    setErrors(clearReminderErrors);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateMedicine(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error('Please check the form', 'Some fields still need your attention.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        dosage: form.dosage.trim(),
        type: form.type,
        startDate: form.startDate,
        endDate: form.endDate,
        expiryDate: form.expiryDate || null,
        notes: form.notes.trim(),
        reminders: form.reminders.map((reminder) => ({
          label: reminder.label,
          customLabel: reminder.customLabel?.trim() || '',
          time: reminder.time,
        })),
      };

      const data = isEdit
        ? await api.put(`/medicines/${medicine._id}`, payload)
        : await api.post('/medicines', payload);

      toast.success(isEdit ? 'Medicine updated' : 'Medicine added', data.message);
      onSaved?.(data.medicine);
      onClose?.();
    } catch (error) {
      if (error.fieldErrors) setErrors(error.fieldErrors);
      toast.error(isEdit ? 'Could not update medicine' : 'Could not add medicine', error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={isEdit ? 'Edit medicine' : 'Add a medicine'}
      description={
        isEdit
          ? 'Changes apply from today onwards. Past dose history is kept.'
          : 'Set the details once — we will create every dose and remind you on time.'
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="medicine-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Add medicine'}
          </Button>
        </>
      }
    >
      <form id="medicine-form" onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Medicine name"
            required
            placeholder="e.g. Metformin"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            error={errors.name}
            autoFocus
            maxLength={80}
          />
          <Input
            label="Dosage"
            required
            placeholder="e.g. 500 mg, 5 ml"
            value={form.dosage}
            onChange={(event) => update('dosage', event.target.value)}
            error={errors.dosage}
            maxLength={60}
          />
        </div>

        <div>
          <p className="label-base">
            Medicine type <span className="text-rose-500">*</span>
          </p>
          <div className="grid grid-cols-4 gap-2">
            {MEDICINE_TYPES.map((type) => {
              const selected = form.type === type.value;
              return (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => update('type', type.value)}
                  aria-pressed={selected}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition',
                    selected
                      ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-100'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50',
                  )}
                >
                  <MedicineTypeIcon type={type.value} className="h-4 w-4" />
                  {type.label}
                </button>
              );
            })}
          </div>
          {errors.type ? <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.type}</p> : null}
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-slate-700">
            <CalendarDays className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Course dates
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Start date"
              type="date"
              required
              value={form.startDate}
              onChange={(event) => update('startDate', event.target.value)}
              error={errors.startDate}
            />
            <Input
              label="End date"
              type="date"
              required
              min={form.startDate}
              value={form.endDate}
              onChange={(event) => update('endDate', event.target.value)}
              error={errors.endDate}
            />
            <Input
              label="Expiry date"
              type="date"
              min={form.startDate}
              value={form.expiryDate}
              onChange={(event) => update('expiryDate', event.target.value)}
              error={errors.expiryDate}
              hint="Optional — we warn you 7 days before."
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="label-base mb-0">
              Reminder times <span className="text-rose-500">*</span>
            </p>
            <span className="text-[11px] font-medium text-slate-400">Up to 8 per day</span>
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Pick a preset or add an exact time. Browser notifications fire at these times.
          </p>

          <div className="grid grid-cols-3 gap-2">
            {REMINDER_PRESETS.map((preset) => {
              const Icon = PRESET_ICONS[preset.label];
              const active = form.reminders.some(
                (reminder) => reminder.label === preset.label && reminder.time === preset.time,
              );
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => togglePreset(preset)}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition',
                    active
                      ? 'border-brand-400 bg-brand-50 text-brand-800 ring-2 ring-brand-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                  )}
                >
                  <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-brand-600' : 'text-slate-400')} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">{preset.title}</span>
                    <span className="block text-[11px] text-slate-400">{preset.description}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {form.reminders.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {form.reminders.map((reminder, index) => (
                <li
                  key={`${reminder.label}-${reminder.time}`}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-slate-700">
                    {reminder.label === 'custom'
                      ? reminder.customLabel || 'Custom'
                      : REMINDER_PRESETS.find((preset) => preset.label === reminder.label)?.title || reminder.label}
                  </span>
                  <span className="text-[13px] font-semibold text-slate-900 tabular-nums">
                    {formatTime(reminder.time)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeReminder(index)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Remove ${formatTime(reminder.time)} reminder`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {errors.reminders ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.reminders}</p> : null}

          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_130px_auto]">
            <Input
              aria-label="Custom reminder name"
              placeholder="Custom reminder name"
              value={customLabel}
              onChange={(event) => setCustomLabel(event.target.value)}
              maxLength={30}
            />
            <Input
              aria-label="Custom reminder time"
              type="time"
              value={customTime}
              onChange={(event) => setCustomTime(event.target.value)}
            />
            <Button variant="secondary" onClick={addCustomReminder} disabled={form.reminders.length >= 8}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add time
            </Button>
          </div>
        </div>

        <Textarea
          label="Notes"
          placeholder="Optional: take with food, after breakfast…"
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          error={errors.notes}
          maxLength={300}
          rows={3}
        />

        <div className="flex gap-2.5 rounded-xl bg-brand-50/70 p-3 text-xs leading-relaxed text-brand-900/80 ring-1 ring-inset ring-brand-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
          <p>
            Reminders use your timezone <span className="font-semibold">{user?.timezone || 'UTC'}</span>. You can change it
            in Settings. Browser notifications must be allowed on this device.
          </p>
        </div>

        <p className="text-[11px] text-slate-400">
          Selected type: <span className="font-semibold text-slate-500">{TYPE_LABELS[form.type]}</span>
        </p>
      </form>
    </Modal>
  );
}
