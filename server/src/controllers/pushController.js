import { PushSubscription } from '../models/PushSubscription.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPublicKey, isPushEnabled, sendTestPush } from '../services/pushService.js';

export const publicKey = asyncHandler(async (_req, res) => {
  res.json({ enabled: isPushEnabled(), publicKey: isPushEnabled() ? getPublicKey() : null });
});

export const subscribe = asyncHandler(async (req, res) => {
  const { endpoint, keys, expirationTime } = req.body;

  await PushSubscription.findOneAndUpdate(
    { endpoint },
    {
      $set: {
        user: req.user._id,
        keys,
        expirationTime: expirationTime ?? null,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  res.status(201).json({ message: 'This device will now receive reminders.' });
});

export const unsubscribe = asyncHandler(async (req, res) => {
  const result = await PushSubscription.deleteOne({
    endpoint: req.body.endpoint,
    user: req.user._id,
  });
  res.json({ removed: result.deletedCount > 0, message: 'This device will no longer receive reminders.' });
});

export const testNotification = asyncHandler(async (req, res) => {
  if (!isPushEnabled()) {
    throw ApiError.badRequest('Push notifications are not configured on the server.');
  }
  const subscriptions = await PushSubscription.countDocuments({ user: req.user._id });
  if (subscriptions === 0) {
    throw ApiError.badRequest('Enable notifications on this device first.');
  }

  const result = await sendTestPush(req.user._id);
  if (result.sent === 0) {
    throw ApiError.badRequest('Could not reach this device. Re-enable notifications and try again.');
  }

  res.json({ message: 'Test notification sent. Check your notification tray.' });
});

export const unsubscribeAll = asyncHandler(async (req, res) => {
  const result = await PushSubscription.deleteMany({ user: req.user._id });
  res.json({ removed: result.deletedCount, message: 'This account no longer has notification devices.' });
});
