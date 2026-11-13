// A ranked list: names with a count each, the bar showing each count against the largest.
// The rows are drawn in the order given, so the same piece serves a list sorted by count and one in a fixed order (hours of the day).

export interface RankRow { label: string; n: number }
const whole = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });

/** `color` is the colour of what is counted. `label` names the list for someone who cannot see it. */
export function RankList({ rows, color = 'var(--brand)', fmt = whole, label }: { rows: RankRow[]; color?: string; fmt?: (n: number) => string; label?: string }) {
  const max = Math.max(1, ...rows.map(r => r.n));
  return (
    <ol className="rank" aria-label={label} style={{ ['--c' as string]: color }}>
      {rows.map((r, i) => (
        <li key={i}>
          <span className="rank-name" title={r.label}>{r.label}</span>
          <span className="rank-track"><i style={{ width: `${Math.max(0.4, (r.n / max) * 86)}%` }} /><b>{fmt(r.n)}</b></span>
        </li>
      ))}
    </ol>
  );
}
