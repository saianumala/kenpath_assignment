import { Router } from 'express';
import { requireAuth } from '../auth/auth.middleware.ts';
import {
  createReadingHandler,
  deleteReadingHandler,
  getReadingsHandler,
  getReportsHandler,
  updateReadingHandler,
} from './readings.controller.ts';

export const readingsRouter = Router();
export const reportsRouter = Router();

readingsRouter.use(requireAuth);
readingsRouter.post('/', createReadingHandler);
readingsRouter.get('/', getReadingsHandler);
readingsRouter.patch('/:id', updateReadingHandler);
readingsRouter.delete('/:id', deleteReadingHandler);

reportsRouter.use(requireAuth);
reportsRouter.get('/', getReportsHandler);
