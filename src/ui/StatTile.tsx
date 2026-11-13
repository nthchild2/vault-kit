import { DAY, fmtDate, fmtNum, fmtShort, t } from './lib/format.ts';
import { toPoints, type Series } from './lib/series.ts';
import { Badge, Delta } from './components.tsx';
import { MiniChart, readings, type MiniPoint } from './charts/readings.tsx';
import type { IconName } from './icons.tsx';

export type Period = 'week' | 'month' | 'quarter' | 'half' | 'year';
export const PERIODS: Record<Period, { days: number; span: string; before: string }> = {
  week: { days: 7, span: '7 days', before: 'the week before' }, month: { days: 30, span: '30 days', before: 'the month before' }, quarter: { days: 91, span: '3 months', before: 'the 3 months before' },
  half: { days: 183, span: '6 months', before: 'the 6 months before' }, year: { days: 365, span: '12 months', before: 'the year before' },
};
/** The colour and icon a measure wears. The app decides it, so a measure looks the same on every screen. */
export interface Look { color: string; icon: IconName }
/** How far back the screen a tile opens should reach: everything when the tile is empty, else a range that holds the tile's period. */
export type TileRange = 'all' | '3m' | '6m' | '1y';
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/** One measure for a period: its average, how that moved against the period before, and every reading in the period. With enough readings a running average is drawn over them as the trend, and the tile says which.
 *  `look` is the measure's colour and icon; `link` gives the address the tile opens. */
export function StatTile({ s, today, period, look: lk, link }: { s: Series; today: string; period: Period; look: Look; link?: (range: TileRange) => string }) {
  const P = PERIODS[period], T = t(today), pts = toPoints(s);
  const cur = pts.filter(p => p.t > T - P.days * DAY), prev = pts.filter(p => p.t <= T - P.days * DAY && p.t > T - 2 * P.days * DAY);
  const style = { ['--c' as string]: lk.color };
  if (!cur.length) return <a className="surface stat" href={link?.('all')} style={style}><div className="caption"><Badge icon={lk.icon} color={lk.color} />{s.label}</div><p className="muted small" style={{ marginTop: 14 }}>Nothing recorded in the last {P.span}.</p></a>;
  const value = mean(cur.map(p => p.v)), diff = prev.length >= Math.max(3, P.days / 6) ? value - mean(prev.map(p => p.v)) : null;
  const points: MiniPoint[] = cur.map(p => ({ date: p.date, v: p.v }));
  const bars = s.agg === 'sum' && points.length <= 45, win = bars ? 0 : readings(points).win;
  const unit = s.unit && s.unit !== 'steps' ? s.unit : '', fmt = (v: number) => `${fmtNum(v, s.decimals)}${unit ? ' ' + unit : ''}`;
  const what = `${s.label}: ${s.agg === 'sum' ? 'daily average' : 'average'} over ${P.span}`;
  return (
    <a className="surface stat" href={link?.(P.days > 183 ? '1y' : P.days > 91 ? '6m' : '3m')} style={style} title={what}>
      <div className="caption"><Badge icon={lk.icon} color={lk.color} />{s.label}</div>
      <div className="figure">{fmtNum(value, s.decimals)}{unit && <small>{unit}</small>}</div>
      {diff != null ? <Delta diff={Number(diff.toFixed(s.decimals))} text={`${fmtNum(Math.abs(diff), s.decimals)} vs ${P.before}`} tone="var(--c)" /> : <span className="delta">{s.agg === 'sum' ? 'Daily average' : 'Average'} · {P.span}</span>}
      <MiniChart points={points} kind={bars ? 'bars' : 'line'} label={what} fmt={fmt} dateFmt={d => (P.days > 300 ? fmtDate(d).slice(0, -5) : fmtShort(d))} />
      <div className="stat-foot">{points.length} {s.agg === 'sum' ? 'daily totals' : 'readings'}{win ? ` · bold line: ${win}-day average` : ''}</div>
    </a>
  );
}
