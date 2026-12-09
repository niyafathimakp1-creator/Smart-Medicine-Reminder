import { useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import {
  enablePushNotifications,
  notificationPermission,
  requestNotificationPermission,
} from '../lib/notifications';
import { Button } from './Button';

/**
 * Slim prompt shown until the user allows notifications. Permission can only
 * be requested after a user gesture, so this banner has an explicit button.
 */
export function NotificationBanner() {
  const [permission, setPermission] = useState(notificationPermission());
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('smr:notif-banner-dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  if (dismissed || permission !== 'default') return null;

  const enable = async () => {
    setBusy(true);
    try {
      await requestNotificationPermission();
      setPermission('granted');
      try {
        await enablePushNotifications();
        toast.success('Reminders enabled', 'You will be notified when a dose is due.');
      } catch (error) {
        toast.warning('In-app reminders enabled', error.message);
      }
    } catch (error) {
      setPermission(notificationPermission());
      toast.error('Notifications not enabled', error.message);
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('smr:notif-banner-dismissed', '1');
    } catch {
      // ignore
    }
  };

  return (
    <div className="mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3 text-white shadow-glow sm:px-5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
        <BellRing className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">Turn on medicine reminders</p>
        <p className="text-[11.5px] leading-snug text-white/80">
          Get a browser notification at the exact time each dose is due.
        </p>
      </div>
      <Button
        size="xs"
        variant="light"
        onClick={enable}
        loading={busy}
        className="shrink-0"
      >
        Enable
      </Button>
      <button
        type="button"
        onClick={close}
        className="shrink-0 rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
        aria-label="Dismiss reminder banner"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
