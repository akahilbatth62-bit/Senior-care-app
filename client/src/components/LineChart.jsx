import { useId } from 'react';
import { formatDate } from '../utils/format';
import styles from './LineChart.module.css';

/*
 * Simple, dependency-free SVG line chart.
 * Accessibility choices:
 *  - role="img" + a text summary (latest / lowest / highest) for screen readers
 *  - each line has a different dash pattern AND marker shape, not only a different colour
 *  - "Show as table" gives the exact numbers to anyone who prefers reading data
 */
const W = 640;
const H = 260;
const PAD = { top: 20, right: 20, bottom: 44, left: 56 };
const DASHES = ['', '8 5', '2 4'];

export default function LineChart({ title, unit, series, data }) {
  const titleId = useId();
  const descId = useId();
  const points = data.filter((d) => series.some((s) => d[s.key] != null));

  if (points.length < 2) {
    return (
      <figure className={styles.figure}>
        <figcaption className={styles.caption}>{title}</figcaption>
        <p className="empty">Add at least two readings to see a trend.</p>
      </figure>
    );
  }

  const values = points.flatMap((d) => series.map((s) => d[s.key]).filter((v) => v != null));
  const min = Math.floor(Math.min(...values) * 0.95);
  const max = Math.ceil(Math.max(...values) * 1.05);
  const x = (i) => PAD.left + (i / (points.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v) => PAD.top + (1 - (v - min) / (max - min || 1)) * (H - PAD.top - PAD.bottom);
  const ticks = [min, Math.round((min + max) / 2), max];

  const summary = series
    .map((s) => {
      const vals = points.map((d) => d[s.key]).filter((v) => v != null);
      if (!vals.length) return null;
      return `${s.label}: latest ${vals.at(-1)} ${unit}, lowest ${Math.min(...vals)}, highest ${Math.max(...vals)}`;
    })
    .filter(Boolean)
    .join('. ');

  return (
    <figure className={styles.figure}>
      <figcaption id={titleId} className={styles.caption}>
        {title}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className={styles.svg}
      >
        <desc id={descId}>
          {`${points.length} readings from ${formatDate(points[0].date)} to ${formatDate(points.at(-1).date)}. ${summary}.`}
        </desc>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className={styles.grid} />
            <text x={PAD.left - 8} y={y(t) + 5} textAnchor="end" className={styles.tick}>
              {t}
            </text>
          </g>
        ))}
        <text x={PAD.left} y={H - 10} className={styles.tick}>
          {formatDate(points[0].date, { weekday: undefined, year: undefined, month: 'short' })}
        </text>
        <text x={W - PAD.right} y={H - 10} textAnchor="end" className={styles.tick}>
          {formatDate(points.at(-1).date, { weekday: undefined, year: undefined, month: 'short' })}
        </text>
        {series.map((s, si) => {
          const pts = points
            .map((d, i) => (d[s.key] != null ? [x(i), y(d[s.key])] : null))
            .filter(Boolean);
          return (
            <g key={s.key}>
              <polyline
                points={pts.map((p) => p.join(',')).join(' ')}
                fill="none"
                stroke={s.color}
                strokeWidth="3"
                strokeDasharray={DASHES[si % DASHES.length]}
              />
              {pts.map(([px, py], i) =>
                si % 2 === 0 ? (
                  <circle key={i} cx={px} cy={py} r="4" fill={s.color} />
                ) : (
                  <rect key={i} x={px - 4} y={py - 4} width="8" height="8" fill={s.color} />
                ),
              )}
            </g>
          );
        })}
      </svg>
      <ul className={styles.legend} aria-hidden="true">
        {series.map((s, si) => (
          <li key={s.key}>
            <svg width="40" height="12">
              <line
                x1="0"
                x2="40"
                y1="6"
                y2="6"
                stroke={s.color}
                strokeWidth="3"
                strokeDasharray={DASHES[si % DASHES.length]}
              />
            </svg>
            {s.label}
          </li>
        ))}
      </ul>
      <details className={styles.details}>
        <summary>Show {title.toLowerCase()} as a table</summary>
        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">{title}</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                {series.map((s) => (
                  <th key={s.key} scope="col">
                    {s.label} ({unit})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((d) => (
                <tr key={d.id}>
                  <th scope="row">{formatDate(d.date)}</th>
                  {series.map((s) => (
                    <td key={s.key}>{d[s.key] ?? '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
