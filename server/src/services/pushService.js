import webpush from 'web-push';
import { env, isProduction } from '../config/env.js';
import { PushSubscription } from '../models/PushSubscription.js';

let configured = false;
let publicKey = '';

function configure() {
  let privateKey = env.VAPID_PRIVATE_KEY;
  let pub = env.VAPID_PUBLIC_KEY;

  if (!privateKey || !pub) {
    if (isProduction) {
      console.warn('⚠️  Web Push disabled: set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in server/.env (npm run vapid).');
      return false;
    }
    // Development convenience: temporary keys so notifications work locally.
    // Subscriptions do not survive a server restart until keys are persisted.
    const generated = webpush.generateVAPIDKeys();
    privateKey = generated.privateKey;
    pub = generated.publicKey;
    console.warn('⚠️  Using temporary VAPID keys. Run "npm run vapid" and add the keys to server/.env for persistent browser notifications.');
  }

  webpush.setVapidDetails(env.VAPID_SUBJECT, pub, privateKey);
  publicKey = pub;
  configured = true;
  return true;
}

configure();

export const isPushEnabled = () => configured;
export const getPublicKey = () => publicKey;

/** Send a notification to every browser registered by a user. */
export async function sendPushToUser(userId, payload) {
  if (!configured) return { sent: 0, failed: 0 };
  const subscriptions = await PushSubscription.find({ user: userId });
  if (subscriptions.length === 0) return { sent: 0, failed: 0 };

  const body = JSON.stringify({
    title: 'Smart Medicine Reminder',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    ...payload,
  });

  let sent = 0;
  let failed = 0;
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
          },
          body,
        );
        sent += 1;
      } catch (error) {
        failed += 1;
        // 404/410 mean the browser subscription is dead - clean it up.
        if (error.statusCode === 404 || error.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: subscription._id }).catch(() => {});
        } else {
          console.error('Push send failed:', error.statusCode || error.message);
        }
      }
    }),
  );
  return { sent, failed };
}

/** Browser notification shown while a tab/app is open (no push needed). */
export async function sendTestPush(userId) {
  return sendPushToUser(userId, {
    title: 'Notifications are working 🎉',
    body: 'You will now receive medicine reminders on this device.',
    url: '/app/settings',
    tag: 'test-notification',
  });
}
