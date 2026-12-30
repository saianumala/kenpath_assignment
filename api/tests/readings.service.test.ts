import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
  aggregate: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
  findFirst: vi.fn(),
}));

const redisMocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  incr: vi.fn(),
}));

vi.mock('../src/db.ts', () => ({
  prisma: {
    reading: {
      findMany: prismaMocks.findMany,
      count: prismaMocks.count,
      aggregate: prismaMocks.aggregate,
      create: prismaMocks.create,
      updateMany: prismaMocks.updateMany,
      deleteMany: prismaMocks.deleteMany,
      findFirst: prismaMocks.findFirst,
    },
  },
}));

vi.mock('../src/redis.ts', () => ({
  redisClient: {
    get: redisMocks.get,
    set: redisMocks.set,
  },
  invalidateReportsCache: redisMocks.incr,
}));

import { listReadings } from '../src/readings/readings.service.ts';
import {
  createReading,
  deleteReading,
  getReports,
  updateReading,
} from '../src/readings/readings.service.ts';

describe('listReadings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMocks.findMany.mockResolvedValue([]);
    prismaMocks.count.mockResolvedValue(45);
    redisMocks.get.mockResolvedValue(null);
    redisMocks.set.mockResolvedValue('OK');
    redisMocks.incr.mockResolvedValue(1);
  });

  it('applies pagination and returns total page metadata', async () => {
    const result = await listReadings('user-1', {
      date: '2026-01-15',
      page: 2,
      limit: 20,
    });

    expect(prismaMocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-1',
          date: new Date('2026-01-15T00:00:00.000Z'),
        },
        skip: 20,
        take: 20,
      }),
    );
    expect(prismaMocks.count).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        date: new Date('2026-01-15T00:00:00.000Z'),
      },
    });
    expect(result.pagination).toEqual({
      page: 2,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
  });

  it('returns month-to-date daily averages for the glucose trend', async () => {
    prismaMocks.aggregate.mockResolvedValue({
      _max: { value: null },
      _min: { value: null },
      _avg: { value: null },
      _count: { _all: 0 },
    });
    prismaMocks.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { date: new Date('2026-02-01T00:00:00.000Z'), value: 100 },
      { date: new Date('2026-02-01T00:00:00.000Z'), value: 141 },
    ]);

    const result = await getReports('user-1', '2026-02-02');

    expect(result.monthlyTrend).toEqual([
      { date: '2026-02-01', average: 120.5, count: 2 },
    ]);
    expect(prismaMocks.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-1',
          date: {
            gte: new Date('2026-02-01T00:00:00.000Z'),
            lte: new Date('2026-02-02T00:00:00.000Z'),
          },
        },
        select: { date: true, value: true },
      }),
    );
    expect(redisMocks.set).toHaveBeenCalledWith(
      'reports:user-1:0:2026-02-02',
      JSON.stringify(result),
      { EX: 300 },
    );
  });

  it('serves report data from Redis when a cached result exists', async () => {
    const cachedReport = {
      selectedDate: '2026-02-02',
      daily: {},
      monthToDate: {},
      monthly: {},
      monthlyTrend: [],
    };
    redisMocks.get
      .mockResolvedValueOnce('3')
      .mockResolvedValueOnce(JSON.stringify(cachedReport));

    await expect(getReports('user-1', '2026-02-02')).resolves.toEqual(
      cachedReport,
    );
    expect(prismaMocks.aggregate).not.toHaveBeenCalled();
  });
});

describe('report cache invalidation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redisMocks.get.mockResolvedValue(null);
    redisMocks.set.mockResolvedValue('OK');
    redisMocks.incr.mockResolvedValue(1);
  });

  it('invalidates after creating, updating, and deleting a reading', async () => {
    prismaMocks.create.mockResolvedValue({ id: 'reading-1' });
    await createReading('user-1', '2026-02-02', 'fasting', 100);
    expect(redisMocks.incr).toHaveBeenLastCalledWith('user-1');

    prismaMocks.updateMany.mockResolvedValue({ count: 1 });
    prismaMocks.findFirst.mockResolvedValue({ id: 'reading-1' });
    await updateReading('user-1', 'reading-1', { value: 110 });
    expect(redisMocks.incr).toHaveBeenCalledTimes(2);

    prismaMocks.deleteMany.mockResolvedValue({ count: 1 });
    await deleteReading('user-1', 'reading-1');
    expect(redisMocks.incr).toHaveBeenCalledTimes(3);
  });

  it('does not invalidate reports when the update or delete finds no reading', async () => {
    prismaMocks.updateMany.mockResolvedValue({ count: 0 });
    prismaMocks.deleteMany.mockResolvedValue({ count: 0 });

    await expect(
      updateReading('user-1', 'missing', { value: 110 }),
    ).resolves.toBeNull();
    await expect(deleteReading('user-1', 'missing')).resolves.toBe(false);
    expect(redisMocks.incr).not.toHaveBeenCalled();
  });
});
