import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { medicineCreateSchema, medicineQuerySchema, medicineUpdateSchema } from '../validators/schemas.js';
import {
  createMedicine,
  deleteMedicine,
  getMedicine,
  listMedicines,
  updateMedicine,
} from '../controllers/medicineController.js';

export const medicineRouter = Router();

medicineRouter.use(requireAuth);

medicineRouter.get('/', validate(medicineQuerySchema, 'query'), listMedicines);
medicineRouter.post('/', validate(medicineCreateSchema), createMedicine);
medicineRouter.get('/:id', getMedicine);
medicineRouter.put('/:id', validate(medicineUpdateSchema), updateMedicine);
medicineRouter.delete('/:id', deleteMedicine);
