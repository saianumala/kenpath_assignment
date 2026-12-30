import type { NextFunction, Request, Response } from 'express';
import {
  DuplicateReadingError,
  createReading,
  deleteReading,
  getReports,
  listReadings,
  updateReading,
} from './readings.service.ts';
import {
  createReadingSchema,
  readingDateFilterSchema,
  reportDateSchema,
  updateReadingSchema,
} from './readings.validation.ts';

function requireUserId(req: Request, res: Response): string | null {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  return userId;
}

function requireReadingId(req: Request, res: Response): string | null {
  const id = req.params.id;
  if (typeof id !== 'string' || id.length === 0) {
    res.status(400).json({ error: 'Invalid reading id' });
    return null;
  }
  return id;
}

function sendValidationError(res: Response, message: string): void {
  res.status(400).json({ error: message });
}

export async function createReadingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const parsed = createReadingSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(
      res,
      'Invalid reading: provide a valid date, slot, and integer value from 40 to 600',
    );
    return;
  }

  try {
    const reading = await createReading(
      userId,
      parsed.data.date,
      parsed.data.slot,
      parsed.data.value,
    );
    res.status(201).json({ reading });
  } catch (error) {
    if (error instanceof DuplicateReadingError) {
      res.status(409).json({ error: error.message });
      return;
    }
    next(error);
  }
}

export async function getReadingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const parsed = readingDateFilterSchema.safeParse(req.query);
  if (!parsed.success) {
    sendValidationError(res, 'Invalid date filter');
    return;
  }

  try {
    const readings = await listReadings(userId, parsed.data.date);
    res.status(200).json({ readings });
  } catch (error) {
    next(error);
  }
}

export async function updateReadingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const id = requireReadingId(req, res);
  if (!id) return;

  const parsed = updateReadingSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, 'Invalid reading update');
    return;
  }

  try {
    const reading = await updateReading(userId, id, parsed.data);
    if (!reading) {
      res.status(404).json({ error: 'Reading not found' });
      return;
    }
    res.status(200).json({ reading });
  } catch (error) {
    if (error instanceof DuplicateReadingError) {
      res.status(409).json({ error: error.message });
      return;
    }
    next(error);
  }
}

export async function deleteReadingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const id = requireReadingId(req, res);
  if (!id) return;

  try {
    const deleted = await deleteReading(userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Reading not found' });
      return;
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function getReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const parsed = reportDateSchema.safeParse(req.query);
  if (!parsed.success) {
    sendValidationError(
      res,
      'A valid, non-future date query parameter is required',
    );
    return;
  }

  try {
    const reports = await getReports(userId, parsed.data.date);
    res.status(200).json(reports);
  } catch (error) {
    next(error);
  }
}
