import { ApiError } from './services/api-client';

export function getToday(): string {
  return new Date().toISOString().slice(0, 10);
}

export function dateToLabel(date: string): string {
  const parsedDate = new Date(`${date.slice(0, 10)}T00:00:00.000Z`);
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsedDate);
}

export function dateRangeToLabel(startDate: string, endDate: string): string {
  if (startDate === endDate) return dateToLabel(startDate);

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);
  const sameMonth = start.getUTCMonth() === end.getUTCMonth();
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const startText = new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(start);

  if (sameMonth && sameYear) {
    return `${startText} – ${end.getUTCDate()}, ${end.getUTCFullYear()}`;
  }

  return `${startText} – ${dateToLabel(endDate)}`;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Unable to reach the server. Check your connection and try again.';
}

export function isValidDate(date: string): boolean {
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(parsedDate.valueOf()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
}
