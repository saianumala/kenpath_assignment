import { describe, expect, it } from 'vitest';
import {
  createReadingSchema,
  listReadingsQuerySchema,
  reportDateSchema,
  updateReadingSchema,
} from '../src/readings/readings.validation.ts';

describe('reading validation', () => {
  it('accepts inclusive glucose boundaries and a valid slot', () => {
    for (const value of [40, 600]) {
      expect(
        createReadingSchema.safeParse({
          date: '2026-01-15',
          slot: 'after_lunch',
          value,
        }).success,
      ).toBe(true);
    }
  });

  it('rejects out-of-range values and impossible calendar dates', () => {
    expect(
      createReadingSchema.safeParse({
        date: '2026-01-15',
        slot: 'fasting',
        value: 39,
      }).success,
    ).toBe(false);
    expect(
      createReadingSchema.safeParse({
        date: '2026-02-30',
        slot: 'fasting',
        value: 100,
      }).success,
    ).toBe(false);
  });

  it('rejects future report dates and empty updates', () => {
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const tomorrowString = tomorrow.toISOString().slice(0, 10);

    expect(reportDateSchema.safeParse({ date: tomorrowString }).success).toBe(
      false,
    );
    expect(updateReadingSchema.safeParse({}).success).toBe(false);
  });

  it('defaults pagination and rejects invalid page or limit values', () => {
    expect(listReadingsQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 20,
    });
    expect(listReadingsQuerySchema.safeParse({ page: '0' }).success).toBe(
      false,
    );
    expect(listReadingsQuerySchema.safeParse({ limit: '101' }).success).toBe(
      false,
    );
    expect(listReadingsQuerySchema.safeParse({ page: '1.5' }).success).toBe(
      false,
    );
  });
});
