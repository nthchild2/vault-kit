// Line charts that stay true to their readings, at tile size and at reading size.
import { useId, useState } from 'react';
import { useWidth } from './useWidth.ts';
import { timeTicks } from './axis.ts';
import { t } from '../lib/format.ts';

export interface MiniPoint { date: string; v: number }

const DAYMS = 864e5;
/** Straight segments from reading to reading. Nothing is drawn that was not measured, and nothing is rounded off. */
const joined = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');

/** What a line chart needs to stay true to its readings: where each one sits in time, which stretches are unbroken (a gap of several missing readings ends a stretch),
 *  and a running average for the trend. The average is over a window of days, is left out where the window holds too few readings, and is never carried across a gap. */
export function readings(points: MiniPoint[]) {
  const ts = points.map(p => t(p.date)), vs = points.map(p => p.v), n = points.length;
  const gaps = ts.slice(1).map((v, i) => v - ts[i]).sort((a, b) => a - b), usual = gaps.length ? gaps[gaps.length >> 1] : DAYMS;
  const runs: number[][] = [];
  ts.forEach((v, i) => { if (i === 0 || v - ts[i - 1] > usual * 3.5) runs.push([]); runs[runs.length - 1].push(i); });
  const spanDays = n ? (ts[n - 1] - ts[0]) / DAYMS : 0;
  let win = spanDays < 45 ? 0 : spanDays <= 200 ? 7 : spanDays <= 400 ? 14 : 30;
  if (usual / DAYMS * 2.5 > win) win = 0;   // readings every few days or less are shown as they are, not averaged
  const avg: (number | null)[] = vs.map(() => null);
  if (win) for (const r of runs) {
    let a = 0, b = 0, sum = 0;
    for (let k = 0; k < r.length; k++) {
      const i = r[k], half = (win / 2) * DAYMS;
      while (b < r.length && ts[r[b]] <= ts[i] + half) sum += vs[r[b++]];
      while (ts[r[a]] < ts[i] - half) sum -= vs[r[a++]];
      if (b - a >= Math.max(3, win / 3 / (usual / DAYMS))) avg[i] = sum / (b - a);
    }
  }
  /** The averaged stretches as lists of reading indexes, split wherever the average is missing. */
  const trend: number[][] = [];
  for (const r of runs) { let cur: number[] = []; for (const i of r) { if (avg[i] == null) { if (cur.length > 1) trend.push(cur); cur = []; } else cur.push(i); } if (cur.length > 1) trend.push(cur); }
  return { ts, vs, n, runs, win, avg, trend };
}

/** One measure over one period at tile size. Every reading sits at its own date and is joined to the next by a straight segment, with a dot on each when there is room.
 *  With enough readings a running average is drawn over them as the trend. Totals over a short period are one bar per day.
 *  Dashed guides mark the highest and lowest reading, and the reading under the pointer is named below. */
export function MiniChart({ points, kind, label, fmt, dateFmt }: { points: MiniPoint[]; kind: 'line' | 'bars'; label: string; fmt: (v: number) => string; dateFmt: (d: string) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const id = useId().replace(/:/g, '');
  const R = readings(points), { ts, vs, n } = R, win = kind === 'line' ? R.win : 0;
  const H = 84, top = Math.max(...vs), low = Math.min(...vs), base = kind === 'bars' ? 0 : low, span = top - base || 1;
  const t0 = ts[0], t1 = ts[n - 1] === t0 ? t0 + DAYMS : ts[n - 1];
  const x = (i: number) => (kind === 'bars' ? ((i + 0.5) / n) * w : n > 1 ? 3 + ((ts[i] - t0) / (t1 - t0)) * (w - 6) : w / 2), y = (v: number) => H - 3 - ((v - base) / span) * (H - 12);
  const at = hover ?? n - 1, bw = Math.max(1.5, w / n - (n > 20 ? 2 : 5));
  const pick = (e: React.MouseEvent) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left; let best = 0; for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; setHover(best); };
  return (
    <>
      <div ref={ref} className="plot" onMouseMove={pick} onMouseLeave={() => setHover(null)}>
        {w > 0 && n > 0 && (
          <svg width={w} height={H} role="img" aria-label={label}>
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c)" stopOpacity="0.22" /><stop offset="1" stopColor="var(--c)" stopOpacity="0" /></linearGradient></defs>
            <line className="guide" x1={0} x2={w} y1={y(top)} y2={y(top)} />
            {kind === 'line' && top !== low && <line className="guide" x1={0} x2={w} y1={y(low)} y2={y(low)} />}
            {kind === 'bars'
              ? points.map((p, i) => <rect key={i} x={x(i) - bw / 2} width={bw} y={y(p.v)} height={Math.max(1, H - 3 - y(p.v))} rx={Math.min(3, bw / 2)} fill="var(--c)" opacity={i === at ? 1 : 0.38} />)
              : <>
                {R.runs.map((r, k) => r.length > 1 && <path key={'a' + k} d={`${joined(r.map(i => [x(i), y(vs[i])]))}L${x(r[r.length - 1])},${H}L${x(r[0])},${H}Z`} fill={`url(#${id})`} />)}
                {R.runs.map((r, k) => <path key={'d' + k} d={joined(r.map(i => [x(i), y(vs[i])]))} fill="none" stroke="var(--c)" strokeWidth={win ? 1 : 1.5} strokeOpacity={win ? 0.5 : 1} strokeLinejoin="round" />)}
                {win > 0 && R.trend.map((r, k) => <path key={'t' + k} d={joined(r.map(i => [x(i), y(R.avg[i]!)]))} fill="none" stroke="var(--c)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
                {n <= 45 && points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r="1.9" fill="var(--c)" />)}
                {hover != null && <line x1={x(at)} x2={x(at)} y1={0} y2={H} stroke="var(--text-3)" strokeWidth="1" />}
                <circle cx={x(at)} cy={y(points[at].v)} r="4" fill="var(--c)" stroke="var(--card-solid)" strokeWidth="2" />
              </>}
          </svg>
        )}
      </div>
      {n > 0 && (
        <div className="axisrow">
          <span>{dateFmt(points[0].date)}</span>
          <span className="readout">{hover != null ? <><b>{fmt(points[at].v)}</b> · {dateFmt(points[at].date)}</> : kind === 'bars' ? <>highest {fmt(top)}</> : <>{fmt(low).split(' ')[0]} – {fmt(top)}</>}</span>
          <span>{dateFmt(points[n - 1].date)}</span>
        </div>
      )}
    </>
  );
}

/** One measure over a period at reading size: each reading at its date, joined by straight segments, with a dot on each when there is room, a labelled value axis and dates.
 *  Lines break where readings are missing; with enough readings a running average is drawn over them. The reading under the pointer is named below the chart. */
export function TraceChart({ points, height = 170, label, fmt, dateFmt }: { points: MiniPoint[]; height?: number; label: string; fmt: (v: number) => string; dateFmt: (d: string) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const RG = 46, B = 20, H = height, pw = Math.max(40, w - RG), R = readings(points), { ts, vs, n, win } = R;
  if (!n) return <div ref={ref} />;
  const from = ts[0], to = ts[n - 1] === ts[0] ? ts[0] + DAYMS : ts[n - 1];
  const lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo || 1) * 0.08;
  const x = (ms: number) => ((ms - from) / (to - from)) * pw, y = (v: number) => 6 + (1 - (v - (lo - pad)) / (hi - lo + 2 * pad || 1)) * (H - 12);
  const at = hover ?? n - 1;
  const pick = (e: React.MouseEvent) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left; let best = 0; for (let i = 1; i < n; i++) if (Math.abs(x(ts[i]) - px) < Math.abs(x(ts[best]) - px)) best = i; setHover(best); };
  return (
    <div className="trace">
      <div ref={ref} onMouseMove={pick} onMouseLeave={() => setHover(null)} style={{ cursor: 'crosshair' }}>
        {w > 0 && (
          <svg className="chart-svg" width={w} height={H + B} role="img" aria-label={label}>
            {[hi, (hi + lo) / 2, lo].map((v, i) => <g key={i}><line className="gridline" x1={0} x2={pw} y1={y(v)} y2={y(v)} /><text x={pw + 8} y={y(v)} dy="0.32em">{fmt(v).split(' ')[0]}</text></g>)}
            {timeTicks(from, to, pw).filter(k => x(k.t) > 16 && x(k.t) < pw - 16).map(k => <text key={k.t} x={x(k.t)} y={H + 15} textAnchor="middle">{k.label}</text>)}
            {R.runs.map((r, k) => <path key={'d' + k} d={joined(r.map(i => [x(ts[i]), y(vs[i])]))} fill="none" stroke="var(--c)" strokeWidth={win ? 1 : 1.5} strokeOpacity={win ? 0.55 : 1} strokeLinejoin="round" />)}
            {win > 0 && R.trend.map((r, k) => <path key={'t' + k} d={joined(r.map(i => [x(ts[i]), y(R.avg[i]!)]))} fill="none" stroke="var(--c)" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />)}
            {n <= 130 && points.map((p, i) => <circle key={i} cx={x(ts[i])} cy={y(p.v)} r={n <= 45 ? 2.2 : 1.6} fill="var(--c)" />)}
            {hover != null && <line x1={x(ts[at])} x2={x(ts[at])} y1={0} y2={H} stroke="var(--text-3)" />}
            <circle cx={x(ts[at])} cy={y(points[at].v)} r="4.5" fill="var(--c)" stroke="var(--ring-bg, var(--card-solid))" strokeWidth="2" />
          </svg>
        )}
      </div>
      <div className="axisrow"><span>{dateFmt(points[0].date)}</span><span className="readout"><b>{fmt(points[at].v)}</b> · {dateFmt(points[at].date)}{hover == null ? ' · latest' : ''}{win ? ` · bold line: ${win}-day average` : ''}</span><span>{dateFmt(points[n - 1].date)}</span></div>
    </div>
  );
}
