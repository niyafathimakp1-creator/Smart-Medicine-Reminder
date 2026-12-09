export const MEDICINE_TYPES = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'capsule', label: 'Capsule' },
  { value: 'syrup', label: 'Syrup' },
  { value: 'drops', label: 'Drops' },
  { value: 'injection', label: 'Injection' },
  { value: 'inhaler', label: 'Inhaler' },
  { value: 'ointment', label: 'Ointment' },
  { value: 'other', label: 'Other' },
];

export const TYPE_LABELS = Object.fromEntries(MEDICINE_TYPES.map((type) => [type.value, type.label]));

export const REMINDER_PRESETS = [
  { label: 'morning', title: 'Morning', time: '08:00', description: '8:00 AM' },
  { label: 'afternoon', title: 'Afternoon', time: '14:00', description: '2:00 PM' },
  { label: 'night', title: 'Night', time: '21:00', description: '9:00 PM' },
];

export const STATUS_STYLES = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
  },
  taken: {
    label: 'Taken',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  missed: {
    label: 'Missed',
    className: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
  },
};

export const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/app/medicines', label: 'Medicines', icon: 'pill' },
  { to: '/app/reminders', label: 'Today’s reminders', icon: 'bell' },
  { to: '/app/history', label: 'History', icon: 'history' },
  { to: '/app/settings', label: 'Settings', icon: 'settings' },
];

export const PAGE_SIZE = 10;
