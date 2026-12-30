import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import styles from '../app.module.css';
import { dateRangeToLabel, dateToLabel } from '../date-utils';

interface GlucoseTrendPoint {
  date: string;
  average: number;
  count: number;
}

interface GlucoseTrendChartProps {
  points: GlucoseTrendPoint[];
  startDate: string;
  endDate: string;
}

export function GlucoseTrendChart({
  points,
  startDate,
  endDate,
}: GlucoseTrendChartProps) {
  return (
    <section className={styles.trendCard} aria-labelledby="trend-title">
      <div className={styles.reportHeader}>
        <div>
          <h3 id="trend-title">Daily glucose trend</h3>
          <p>{dateRangeToLabel(startDate, endDate)}</p>
        </div>
        <span className={styles.trendUnit}>mg/dL</span>
      </div>
      {points.length === 0 ? (
        <p className={styles.emptyState}>
          No readings in this month-to-date period yet.
        </p>
      ) : (
        <div
          className={styles.trendChart}
          role="img"
          aria-label={`Daily average glucose trend, ${dateRangeToLabel(startDate, endDate)}: ${points
            .map(
              ({ date, average, count }) =>
                `${dateToLabel(date)} ${average.toFixed(1)} mg/dL from ${count} readings`,
            )
            .join('; ')}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={points}
              margin={{ top: 12, right: 12, bottom: 4, left: 0 }}
            >
              <CartesianGrid stroke="#e6eee8" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => value.slice(8, 10)}
                tickLine={false}
                axisLine={false}
                minTickGap={12}
              />
              <YAxis
                domain={['dataMin - 20', 'dataMax + 20']}
                tickLine={false}
                axisLine={false}
                width={42}
              />
              <Tooltip
                labelFormatter={(value) => dateToLabel(String(value))}
                formatter={(value) => [
                  `${Number(value).toFixed(1)} mg/dL`,
                  'Daily average',
                ]}
              />
              <Line
                type="monotone"
                dataKey="average"
                name="Daily average"
                stroke="#1b6348"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#1b6348' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
