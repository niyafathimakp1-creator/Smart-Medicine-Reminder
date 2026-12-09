import { api } from './api';

const NOTIFIED_KEY = 'smr:notified-doses';
const NOTIFY_TTL = 12 * 60 * 60 * 1000; // don't re-alert the same dose for 12h

function readNotified() {
  try {
    return JSON.parse(localStorage.getItem(NOTIFIED_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeNotified(map) {
  try {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(map));
  } catch {
    // Storage may be unavailable in private mode - notifications still work.
  }
}

export function wasDoseNotified(doseId) {
  const at = readNotified()[doseId];
  return Boolean(at && Date.now() - at < NOTIFY_TTL);
}

export function markDoseNotified(doseId) {
  const now = Date.now();
  const map = readNotified();
  for (const [key, value] of Object.entries(map)) {
    if (now - value > NOTIFY_TTL) delete map[key];
  }
  map[doseId] = now;
  writeNotified(map);
}

export function notificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (notificationPermission() === 'unsupported') {
    throw new Error('This browser does not support notifications.');
  }
  if (Notification.permission === 'denied') {
    throw new Error('Notifications are blocked. Allow them in your browser site settings, then try again.');
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted.');
  }
  return permission;
}

export function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) output[index] = raw.charCodeAt(index);
  return output;
}

export async function getServiceWorkerRegistration() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

/** Show a notification via the service worker (falls back to the Notification API). */
export async function showLocalNotification({ title, body, tag, url = '/app/reminders' }) {
  if (notificationPermission() !== 'granted') return false;

  const options = {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag,
    renotify: Boolean(tag),
    data: { url },
  };

  try {
    const registration = await getServiceWorkerRegistration();
    if (registration?.showNotification) {
      await registration.showNotification(title, options);
      return true;
    }
    // eslint-disable-next-line no-new
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

/** Ask permission, subscribe this browser to Web Push and save it on the server. */
export async function enablePushNotifications() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Push notifications are not supported in this browser. In-app reminders will still work.');
  }
  if (!window.isSecureContext && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    throw new Error('Browser notifications require HTTPS (or localhost).');
  }

  await requestNotificationPermission();

  const config = await api.get('/push/public-key');
  if (!config?.enabled || !config?.publicKey) {
    throw new Error('Browser push is not configured on the server yet. In-app reminders will still work.');
  }

  const registration = await getServiceWorkerRegistration();
  if (!registration) throw new Error('The notification service worker is not ready. Reload the page and try again.');

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.publicKey),
    });
  }

  await api.post('/push/subscribe', subscription.toJSON());
  try {
    localStorage.setItem('smr:push-enabled', '1');
  } catch {
    // ignore
  }
  return subscription;
}

export async function disablePushNotifications() {
  try {
    localStorage.removeItem('smr:push-enabled');
  } catch {
    // ignore
  }
  const registration = await getServiceWorkerRegistration();
  if (!registration) return;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  try {
    await api.delete('/push/subscribe', { endpoint: subscription.endpoint });
  } catch {
    // still unsubscribe locally
  }
  await subscription.unsubscribe().catch(() => {});
}

export function pushEnabledLocally() {
  try {
    return localStorage.getItem('smr:push-enabled') === '1' && notificationPermission() === 'granted';
  } catch {
    return false;
  }
}

export async function sendTestPushNotification() {
  return api.post('/push/test');
}
