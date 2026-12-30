import { Prisma } from '../generated/prisma/client.ts';
import { prisma } from '../db.ts';
import { invalidateReportsCache, redisClient } from '../redis.ts';
import type { ReadingSlot } from '../generated/prisma/client.ts';

const reportsCacheTtlSeconds = 300;

export class DuplicateReadingError extends Error {
  constructor() {
    super('A reading already exists for this date and slot');
    this.name = 'DuplicateReadingError';
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

function dateToDatabaseDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export async function createReading(
  userId: string,
  date: string,
  slot: ReadingSlot,
  value: number,
) {
  try {
    const reading = await prisma.reading.create({
      data: { userId, date: dateToDatabaseDate(date), slot, value },
    });
    await invalidateReportsCache(userId);
    return reading;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateReadingError();
    }
    throw error;
  }
}

export async function listReadings(
  userId: string,
  options: { date?: string; page: number; limit: number },
) {
  const { date, page, limit } = options;
  const where = {
    userId,
    ...(date ? { date: dateToDatabaseDate(date) } : {}),
  };
  const [readings, total] = await Promise.all([
    prisma.reading.findMany({
      where,
      orderBy: [{ date: 'asc' }, { slot: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.reading.count({ where }),
  ]);

  return {
    readings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateReading(
  userId: string,
  id: string,
  data: { date?: string; slot?: ReadingSlot; value?: number },
) {
  try {
    const result = await prisma.reading.updateMany({
      where: { id, userId },
      data: {
        ...(data.date ? { date: dateToDatabaseDate(data.date) } : {}),
        ...(data.slot ? { slot: data.slot } : {}),
        ...(data.value !== undefined ? { value: data.value } : {}),
      },
    });

    if (result.count === 0) {
      return null;
    }

    await invalidateReportsCache(userId);
    return prisma.reading.findFirst({ where: { id, userId } });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateReadingError();
    }
    throw error;
  }
}

export async function deleteReading(
  userId: string,
  id: string,
): Promise<boolean> {
  const result = await prisma.reading.deleteMany({ where: { id, userId } });
  if (result.count > 0) {
    await invalidateReportsCache(userId);
  }
  return result.count > 0;
}

function addDays(date: string, days: number): string {
  const result = dateToDatabaseDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function firstOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

function previousMonthRange(date: string): {
  startDate: string;
  endDate: string;
} {
  const currentMonthStart = firstOfMonth(date);
  const endDate = addDays(currentMonthStart, -1);
  return { startDate: firstOfMonth(endDate), endDate };
}

async function aggregateRange(
  userId: string,
  startDate: string,
  endDate: string,
) {
  const aggregate = await prisma.reading.aggregate({
    where: {
      userId,
      date: {
        gte: dateToDatabaseDate(startDate),
        lte: dateToDatabaseDate(endDate),
      },
    },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
    _count: { _all: true },
  });

  const count = aggregate._count._all;
  return {
    startDate,
    endDate,
    highest: count === 0 ? null : aggregate._max.value,
    lowest: count === 0 ? null : aggregate._min.value,
    average:
      count === 0 || aggregate._avg.value === null
        ? null
        : Math.round((aggregate._avg.value + Number.EPSILON) * 10) / 10,
    count,
  };
}

export async function getReports(userId: string, selectedDate: string) {
  const cacheVersion =
    (await redisClient.get(`reports:version:${userId}`)) ?? '0';
  const cacheKey = `reports:${userId}:${cacheVersion}:${selectedDate}`;
  const cachedReports = await redisClient.get(cacheKey);
  if (cachedReports !== null) {
    return JSON.parse(cachedReports) as Awaited<
      ReturnType<typeof getReportsFromDatabase>
    >;
  }

  const reports = await getReportsFromDatabase(userId, selectedDate);
  await redisClient.set(cacheKey, JSON.stringify(reports), {
    EX: reportsCacheTtlSeconds,
  });
  return reports;
}

async function getReportsFromDatabase(userId: string, selectedDate: string) {
  const dailyStart = selectedDate;
  const monthStart = firstOfMonth(selectedDate);
  const previousMonth = previousMonthRange(selectedDate);

  const [daily, monthToDate, monthly, readings, trendReadings] =
    await Promise.all([
      aggregateRange(userId, dailyStart, selectedDate),
      aggregateRange(userId, monthStart, selectedDate),
      aggregateRange(userId, previousMonth.startDate, previousMonth.endDate),
      prisma.reading.findMany({
        where: { userId, date: dateToDatabaseDate(selectedDate) },
        orderBy: { slot: 'asc' },
      }),
      prisma.reading.findMany({
        where: {
          userId,
          date: {
            gte: dateToDatabaseDate(monthStart),
            lte: dateToDatabaseDate(selectedDate),
          },
        },
        select: { date: true, value: true },
        orderBy: [{ date: 'asc' }, { slot: 'asc' }],
      }),
    ]);
  const dailyTotals = new Map<string, { total: number; count: number }>();
  for (const reading of trendReadings) {
    const date = reading.date.toISOString().slice(0, 10);
    const total = dailyTotals.get(date) ?? { total: 0, count: 0 };
    total.total += reading.value;
    total.count += 1;
    dailyTotals.set(date, total);
  }
  const monthlyTrend = [...dailyTotals].map(([date, summary]) => ({
    date,
    average:
      Math.round((summary.total / summary.count + Number.EPSILON) * 10) / 10,
    count: summary.count,
  }));

  return {
    selectedDate,
    daily: { ...daily, readings },
    monthToDate,
    monthly,
    monthlyTrend,
  };
}
