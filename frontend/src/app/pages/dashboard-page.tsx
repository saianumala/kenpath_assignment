import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import styles from '../app.module.css';
import {
  ApiError,
  createReading,
  deleteReading,
  getReadings,
  getReports,
  signOut,
  updateReading,
} from '../services/api-client';
import type {
  Reading,
  ReadingSlot,
  Reports,
  User,
} from '../services/api-client';
import { ReportCard } from '../components/report-card';
import { ReadingSlotCard } from '../components/reading-slot-card';
import { GlucoseTrendChart } from '../components/glucose-trend-chart';
import {
  dateToLabel,
  getErrorMessage,
  getToday,
  isValidDate,
} from '../date-utils';
import { readingSlots } from '../reading-slots';

interface DashboardPageProps {
  user: User;
  onSignedOut: () => void;
  onSessionExpired: () => void;
}

export function DashboardPage({
  user,
  onSignedOut,
  onSessionExpired,
}: DashboardPageProps) {
  const [selectedDate, setSelectedDate] = useState(getToday);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [reports, setReports] = useState<Reports | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeSlot, setActiveSlot] = useState<ReadingSlot | null>(null);
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPageError('');
    setReadings([]);
    setReports(null);

    Promise.all([getReadings(selectedDate), getReports(selectedDate)])
      .then(([readingResult, reportResult]) => {
        if (!active) return;
        setReadings(readingResult.readings);
        setReports(reportResult);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          onSessionExpired();
        } else {
          setPageError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onSessionExpired, selectedDate, refreshVersion]);

  async function handleSaveReading(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeSlot) return;
    setActionError('');
    setNotice('');

    if (!isValidDate(selectedDate) || selectedDate > getToday()) {
      setActionError('Date cannot be in the future.');
      return;
    }
    if (!value.trim()) {
      setActionError('Please enter a glucose value.');
      return;
    }
    const numericValue = Number(value);
    if (
      !Number.isInteger(numericValue) ||
      numericValue < 40 ||
      numericValue > 600
    ) {
      setActionError('Value must be a whole number between 40 and 600 mg/dL.');
      return;
    }

    const existing = readings.find((reading) => reading.slot === activeSlot);
    setSubmitting(true);
    try {
      if (existing) {
        await updateReading(existing.id, numericValue);
        setNotice('Reading updated.');
      } else {
        await createReading({
          date: selectedDate,
          slot: activeSlot,
          value: numericValue,
        });
        setNotice('Reading added.');
      }
      setActiveSlot(null);
      setValue('');
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
      } else {
        setActionError(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteReading(reading: Reading) {
    setActionError('');
    setNotice('');
    setSubmitting(true);
    try {
      await deleteReading(reading.id);
      setNotice('Reading deleted.');
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
      } else {
        setActionError(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setPageError('');
    setSigningOut(true);
    try {
      await signOut();
      onSignedOut();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
      } else {
        setPageError(getErrorMessage(error));
      }
    } finally {
      setSigningOut(false);
    }
  }

  function startEditing(slot: ReadingSlot, reading?: Reading) {
    setActionError('');
    setNotice('');
    setActiveSlot(slot);
    setValue(reading ? String(reading.value) : '');
  }

  const selectedDateIsFuture = selectedDate > getToday();

  return (
    <main className={styles.page}>
      <header className={styles.topBar}>
        <a className={styles.brand} href="/" aria-label="Sweety home">
          <span className={styles.brandMark} aria-hidden="true">
            S
          </span>
          <span>Sweety</span>
        </a>
        <div className={styles.userControls}>
          <span className={styles.welcome}>Hello, {user.name}</span>
          <button
            className={styles.secondaryButton}
            disabled={signingOut}
            onClick={handleSignOut}
            type="button"
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </header>

      <div className={styles.content}>
        <section className={styles.pageHeading}>
          <div>
            <p className={styles.eyebrow}>YOUR GLUCOSE JOURNAL</p>
            <h1>Daily readings</h1>
            <p className={styles.muted}>
              A clear picture of your day, one reading at a time.
            </p>
          </div>
          <label className={styles.datePicker}>
            <span>Choose a date</span>
            <input
              aria-label="Choose a date"
              max={getToday()}
              onChange={(event) => {
                if (!event.target.value) {
                  setActionError('Please choose a valid date.');
                  return;
                }
                setLoading(true);
                setSelectedDate(event.target.value);
                setActiveSlot(null);
                setActionError('');
                setNotice('');
              }}
              required
              type="date"
              value={selectedDate}
            />
          </label>
        </section>

        {pageError && (
          <p className={styles.error} role="alert">
            {pageError}
          </p>
        )}
        {actionError && (
          <p className={styles.error} role="alert">
            {actionError}
          </p>
        )}
        {notice && (
          <p className={styles.success} role="status">
            {notice}
          </p>
        )}
        {selectedDateIsFuture && (
          <p className={styles.error}>Date cannot be in the future.</p>
        )}

        <section className={styles.section} aria-labelledby="readings-title">
          <div className={styles.sectionHeading}>
            <div>
              <h2 id="readings-title">Readings</h2>
              <p>{dateToLabel(selectedDate)}</p>
            </div>
            <span className={styles.countBadge}>
              {readings.length} of 4 slots
            </span>
          </div>

          {loading ? (
            <p className={styles.loading} role="status">
              Loading readings and reports…
            </p>
          ) : (
            <div className={styles.slotGrid}>
              {readingSlots.map((slot) => {
                const reading = readings.find((item) => item.slot === slot.id);
                return (
                  <ReadingSlotCard
                    busy={submitting || loading}
                    dateIsFuture={selectedDateIsFuture}
                    editing={activeSlot === slot.id}
                    key={slot.id}
                    onCancel={() => {
                      setActiveSlot(null);
                      setValue('');
                      setActionError('');
                    }}
                    onDelete={(item) => void handleDeleteReading(item)}
                    onEdit={() => startEditing(slot.id, reading)}
                    onInvalidValue={(isMissing) => {
                      setActionError(
                        isMissing
                          ? 'Please enter a glucose value.'
                          : 'Value must be a whole number between 40 and 600 mg/dL.',
                      );
                    }}
                    onSubmit={handleSaveReading}
                    onValueChange={(nextValue) => {
                      setValue(nextValue);
                      setActionError('');
                    }}
                    reading={reading}
                    slot={slot}
                    value={value}
                  />
                );
              })}
            </div>
          )}
        </section>

        <section className={styles.section} aria-labelledby="reports-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>AT A GLANCE</p>
              <h2 id="reports-title">Reports</h2>
            </div>
          </div>
          {reports && (
            <>
              <GlucoseTrendChart
                endDate={reports.monthToDate.endDate}
                points={reports.monthlyTrend}
                startDate={reports.monthToDate.startDate}
              />
              <div className={styles.reportGrid}>
                <ReportCard title="Daily" summary={reports.daily}>
                  {reports.daily.count > 0 && (
                    <ul
                      className={styles.dailyList}
                      aria-label="Daily readings by slot"
                    >
                      {reports.daily.readings.map((reading) => {
                        const slot = readingSlots.find(
                          (item) => item.id === reading.slot,
                        );
                        return (
                          <li key={reading.id}>
                            <span>{slot?.label ?? reading.slot}</span>
                            <strong>{reading.value} mg/dL</strong>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </ReportCard>
                <ReportCard
                  title="Month to date"
                  summary={reports.monthToDate}
                />
                <ReportCard title="Previous month" summary={reports.monthly} />
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
