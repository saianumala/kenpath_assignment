import { z } from 'zod';

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
    );
  }, 'Date must be a valid calendar date')
  .refine(
    (value) => value <= new Date().toISOString().slice(0, 10),
    'Date cannot be in the future',
  );

const slotSchema = z.enum([
  'fasting',
  'after_breakfast',
  'after_lunch',
  'after_dinner',
]);
const valueSchema = z.number().int().min(40).max(600);

export const createReadingSchema = z
  .object({
    date: dateOnlySchema,
    slot: slotSchema,
    value: valueSchema,
  })
  .strict();

export const updateReadingSchema = z
  .object({
    date: dateOnlySchema.optional(),
    slot: slotSchema.optional(),
    value: valueSchema.optional(),
  })
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    'At least one field must be provided',
  );

const paginationQueryInteger = (maximum: number, fallback: number) =>
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().max(maximum))
    .default(fallback);

export const listReadingsQuerySchema = z
  .object({
    date: dateOnlySchema.optional(),
    page: paginationQueryInteger(100_000, 1),
    limit: paginationQueryInteger(100, 20),
  })
  .strict();

export const reportDateSchema = z
  .object({
    date: dateOnlySchema,
  })
  .strict();
