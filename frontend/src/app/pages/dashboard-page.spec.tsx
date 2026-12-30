import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './dashboard-page';
import type { Reports, User } from '../services/api-client';

const api = vi.hoisted(() => ({
  createReading: vi.fn(),
  deleteReading: vi.fn(),
  getReadings: vi.fn(),
  getReports: vi.fn(),
  signOut: vi.fn(),
  updateReading: vi.fn(),
}));

vi.mock('../services/api-client', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../services/api-client')>();
  return { ...actual, ...api };
});

const user: User = {
  id: 'user-1',
  name: 'Sam Patient',
  email: 'sam@example.com',
};

function emptyReports(date: string): Reports {
  const emptyRange = {
    startDate: date,
    endDate: date,
    highest: null,
    lowest: null,
    average: null,
    count: 0,
  };
  return {
    selectedDate: date,
    daily: { ...emptyRange, readings: [] },
    monthToDate: emptyRange,
    monthly: emptyRange,
  };
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getReadings.mockResolvedValue({ readings: [] });
    api.getReports.mockImplementation(async (date: string) =>
      emptyReports(date),
    );
    api.createReading.mockResolvedValue({});
  });

  it('loads the dashboard and refreshes after saving a reading', async () => {
    const onSessionExpired = vi.fn();
    render(
      <DashboardPage
        onSessionExpired={onSessionExpired}
        onSignedOut={vi.fn()}
        user={user}
      />,
    );

    await waitFor(() => {
      expect(api.getReports).toHaveBeenCalled();
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Add reading' })[0]);
    fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), {
      target: { value: '110' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));

    await waitFor(() => {
      expect(api.createReading).toHaveBeenCalledWith({
        date: expect.any(String),
        slot: 'fasting',
        value: 110,
      });
      expect(api.getReadings).toHaveBeenCalledTimes(2);
      expect(api.getReports).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByRole('status').textContent).toContain('Reading added.');
    expect(onSessionExpired).not.toHaveBeenCalled();
  });
});
