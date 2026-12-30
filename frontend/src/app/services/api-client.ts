export type ReadingSlot =
  'fasting' | 'after_breakfast' | 'after_lunch' | 'after_dinner';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Reading {
  id: string;
  date: string;
  slot: ReadingSlot;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReportSummary {
  startDate: string;
  endDate: string;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

export interface Reports {
  selectedDate: string;
  daily: ReportSummary & { readings: Reading[] };
  monthToDate: ReportSummary;
  monthly: ReportSummary;
  monthlyTrend: { date: string; average: number; count: number }[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });
  const payload: { error?: string } | null =
    response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new ApiError(
      payload?.error ?? 'The request could not be completed.',
      response.status,
    );
  }

  return payload as T;
}

export async function getCurrentUser(): Promise<{ user: User }> {
  return request('/api/auth/me');
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: User }> {
  return request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function signIn(input: {
  email: string;
  password: string;
}): Promise<{ user: User }> {
  return request('/api/auth/signin', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function signOut(): Promise<void> {
  await request<void>('/api/auth/logout', { method: 'POST' });
}

export async function getReadings(
  date: string,
  page = 1,
  limit = 20,
): Promise<{ readings: Reading[]; pagination: Pagination }> {
  const query = new URLSearchParams({
    date,
    page: String(page),
    limit: String(limit),
  });
  return request(`/readings?${query}`);
}

export async function getReports(date: string): Promise<Reports> {
  return request(`/reports?date=${encodeURIComponent(date)}`);
}

export async function createReading(input: {
  date: string;
  slot: ReadingSlot;
  value: number;
}): Promise<{ reading: Reading }> {
  return request('/readings', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateReading(
  id: string,
  value: number,
): Promise<{ reading: Reading }> {
  return request(`/readings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ value }),
  });
}

export async function deleteReading(id: string): Promise<void> {
  await request<void>(`/readings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
