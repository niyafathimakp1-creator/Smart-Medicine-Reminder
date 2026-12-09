import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';
import { api } from '../lib/api';
import {
  markDoseNotified,
  showLocalNotification,
  wasDoseNotified,
} from '../lib/notifications';
import { useToast } from '../context/ToastContext.jsx';

/**
 * Polls the API for doses that are due and raises both an in-app toast and a
 * browser notification. Runs while the app tab is open; Web Push (registered
 * in Settings) covers the closed-tab case.
 */
export function useReminderPolling() {
  const { user } = useContext(AuthContext);
  const toast = useToast();

  const check = useCallback(async () => {
    if (!user) return;
    try {
      const { doses } = await api.get('/reminders/due?lookbackMinutes=10&aheadMinutes=1');
      for (const dose of doses) {
        if (wasDoseNotified(dose._id)) continue;
        const medicineName = dose.medicine?.name || 'your medicine';
        const dosage = dose.medicine?.dosage ? `${dose.medicine.dosage} · ` : '';
        const title = `Time for ${medicineName}`;
        const body = `${dosage}${dose.label} dose at ${dose.localTime}`;

        markDoseNotified(dose._id);
        showLocalNotification({ title, body, tag: `dose-${dose._id}` });
        toast.info(title, body, 9000);
        window.dispatchEvent(new CustomEvent('smr:dose-due', { detail: dose }));
      }
    } catch {
      // Silent: polling must never interrupt the user.
    }
  }, [user, toast]);

  useEffect(() => {
    if (!user) return undefined;
    check();
    const timer = window.setInterval(check, 30_000);
    const onFocus = () => check();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user, check]);
}

/** Small helper used by pages that want to reload when a dose becomes due. */
export function useDoseDueListener(callback) {
  useEffect(() => {
    if (typeof callback !== 'function') return undefined;
    const handler = (event) => callback(event.detail);
    window.addEventListener('smr:dose-due', handler);
    return () => window.removeEventListener('smr:dose-due', handler);
  }, [callback]);
}
