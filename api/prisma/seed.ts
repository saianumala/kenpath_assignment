import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';
import type { ReadingSlot } from '../src/generated/prisma/client.ts';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const databaseUrl = requiredEnv('DATABASE_URL');
const name = requiredEnv('SEED_USER_NAME');
const email = requiredEnv('SEED_USER_EMAIL').toLowerCase();
const password = requiredEnv('SEED_USER_PASSWORD');

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('SEED_USER_EMAIL must be a valid email address');
}
if (
  Buffer.byteLength(password, 'utf8') < 8 ||
  Buffer.byteLength(password, 'utf8') > 72
) {
  throw new Error('SEED_USER_PASSWORD must be between 8 and 72 UTF-8 bytes');
}

const slots: ReadingSlot[] = [
  'fasting',
  'after_breakfast',
  'after_lunch',
  'after_dinner',
];
const sampleValues = [
  [108, 142, 128, 135],
  [102, 138, 121, 130],
  [98, 146, 125, 132],
];
const previousMonthSampleReadings: {
  dayOfMonth: number;
  slot: ReadingSlot;
  value: number;
}[] = [
  { dayOfMonth: 5, slot: 'fasting', value: 106 },
  { dayOfMonth: 12, slot: 'after_breakfast', value: 139 },
  { dayOfMonth: 19, slot: 'after_lunch', value: 124 },
  { dayOfMonth: 26, slot: 'after_dinner', value: 132 },
];

function dateDaysAgo(daysAgo: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date;
}

function dateInPreviousMonth(dayOfMonth: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - 1);
  date.setUTCDate(dayOfMonth);
  return date;
}

async function seed(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    await prisma.$connect();
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.upsert({
      where: { email },
      create: { name, email, passwordHash },
      update: { name, passwordHash },
      select: { id: true },
    });

    for (let dayIndex = 0; dayIndex < sampleValues.length; dayIndex += 1) {
      const date = dateDaysAgo(sampleValues.length - dayIndex - 1);
      for (let slotIndex = 0; slotIndex < slots.length; slotIndex += 1) {
        const slot = slots[slotIndex];
        const value = sampleValues[dayIndex][slotIndex];
        if (!slot || value === undefined) {
          throw new Error('Invalid seed readings configuration');
        }

        await prisma.reading.upsert({
          where: {
            userId_date_slot: { userId: user.id, date, slot },
          },
          create: { userId: user.id, date, slot, value },
          update: { value },
        });
      }
    }

    for (const reading of previousMonthSampleReadings) {
      const date = dateInPreviousMonth(reading.dayOfMonth);
      await prisma.reading.upsert({
        where: {
          userId_date_slot: { userId: user.id, date, slot: reading.slot },
        },
        create: {
          userId: user.id,
          date,
          slot: reading.slot,
          value: reading.value,
        },
        update: { value: reading.value },
      });
    }

    console.log(
      `Seeded demo user and ${sampleValues.length * slots.length + previousMonthSampleReadings.length} readings.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((error: unknown) => {
  console.error('Failed to seed demo data', error);
  process.exitCode = 1;
});
