import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { dueRemindersQuerySchema, upcomingQuerySchema } from '../validators/schemas.js';
import {
  dueReminders,
  todayReminders,
  upcomingReminders,
} from '../controllers/reminderController.js';

export const reminderRouter = Router();

reminderRouter.use(requireAuth);

reminderRouter.get('/today', todayReminders);
reminderRouter.get('/upcoming', validate(upcomingQuerySchema, 'query'), upcomingReminders);
reminderRouter.get('/due', validate(dueRemindersQuerySchema, 'query'), dueReminders);
