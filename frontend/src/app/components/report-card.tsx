import type { ReactNode } from 'react';
import styles from '../app.module.css';
import { dateRangeToLabel } from '../date-utils';
import type { ReportSummary } from '../services/api-client';

interface ReportCardProps {
  title: string;
  summary: ReportSummary;
  children?: ReactNode;
}

export function ReportCard({ title, summary, children }: ReportCardProps) {
  return (
    <section className={styles.reportCard} aria-label={`${title} report`}>
      <div className={styles.reportHeader}>
        <div>
          <h3>{title}</h3>
          <p>{dateRangeToLabel(summary.startDate, summary.endDate)}</p>
        </div>
        <span className={styles.countBadge}>
          {summary.count} {summary.count === 1 ? 'reading' : 'readings'}
        </span>
      </div>
      {summary.count === 0 ? (
        <p className={styles.emptyState}>No readings in this period yet.</p>
      ) : (
        <dl className={styles.metrics}>
          <div>
            <dt>Highest</dt>
            <dd>
              {summary.highest} <span>mg/dL</span>
            </dd>
          </div>
          <div>
            <dt>Lowest</dt>
            <dd>
              {summary.lowest} <span>mg/dL</span>
            </dd>
          </div>
          <div>
            <dt>Average</dt>
            <dd>
              {summary.average?.toFixed(1)} <span>mg/dL</span>
            </dd>
          </div>
        </dl>
      )}
      {children}
    </section>
  );
}
