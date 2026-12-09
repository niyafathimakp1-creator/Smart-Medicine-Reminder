import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { doseHistoryQuerySchema, doseStatusSchema } from '../validators/schemas.js';
import { deleteDose, doseHistory, updateDoseStatus } from '../controllers/doseController.js';

export const doseRouter = Router();

doseRouter.use(requireAuth);

doseRouter.get('/history', validate(doseHistoryQuerySchema, 'query'), doseHistory);
doseRouter.patch('/:id/status', validate(doseStatusSchema), updateDoseStatus);
doseRouter.delete('/:id', deleteDose);
