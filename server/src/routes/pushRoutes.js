import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { pushSubscribeSchema, pushUnsubscribeSchema } from '../validators/schemas.js';
import {
  publicKey,
  subscribe,
  testNotification,
  unsubscribe,
  unsubscribeAll,
} from '../controllers/pushController.js';

export const pushRouter = Router();

pushRouter.get('/public-key', publicKey);
pushRouter.post('/subscribe', requireAuth, validate(pushSubscribeSchema), subscribe);
pushRouter.delete('/subscribe', requireAuth, validate(pushUnsubscribeSchema), unsubscribe);
pushRouter.post('/test', requireAuth, testNotification);
pushRouter.delete('/all', requireAuth, unsubscribeAll);
