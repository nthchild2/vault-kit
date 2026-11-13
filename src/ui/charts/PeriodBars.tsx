// Counts per period as bars: one bar for each year, month or week, stacked by where the count came from when there is more than one series.
// Bars start at zero, so their heights can be compared; a period with nothing in it is an empty slot, not a missing one.
import { useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { fmtCompact } from '../lib/format.ts';
import { useWidth } from './useWidth.ts';

/** One part of each bar. Its colour follows what it stands for, never its place in the stack. */
export interface BarSeries { key: string; label: string; color: string }
/** One bar: the period's full name (shown under the pointer), a shorter one for the axis if it should be labelled there, and its value for each series. */
export interface BarPeriod { label: string; tick?: string; values: Record<string, number> }

const GL = 46, T = 10, B = 24;
const whole = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });

/** `unit` names what is counted, singular and plural, for the total under the pointer. `onPick` makes a bar something to click. */
export function PeriodBars({ periods, series, height = 260, label, unit = ['record', 'records'], fmt = whole, onPick }: {
  periods: BarPeriod[]; series: BarSeries[]; height?: number; label: string; unit?: [string, string]; fmt?: (n: number) => string; onPick?: (period: BarPeriod, index: number) => void;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<{ i: number; cx: number; cy: number } | null>(null);
  const n = periods.length, pw = Math.max(40, w - GL - 8), ph = height - T - B;
  const totals = periods.map(p => series.reduce((a, s) => a + (p.values[s.key] ?? 0), 0));
  const y = scaleLinear().domain([0, Math.max(1, ...totals)]).nice(4).range([T + ph, T]);
  const band = n ? pw / n : pw, bw = band < 4 ? band : Math.min(28, Math.max(2, band * 0.62)), gap = bw >= 6 && series.length > 1 ? 2 : 0;
  // axis labels: every period that has one, thinned from the left so that no two touch
  const ticks: { i: number; text: string }[] = [];
  let edge = -Infinity;
  periods.forEach((p, i) => {
    const text = p.tick ?? (periods.some(q => q.tick != null) ? null : p.label);
    if (text == null) return;
    const cx = GL + band * (i + 0.5), half = text.length * 3.3 + 6;
    if (cx - half < edge || cx + half > GL + pw + 8) return;
    ticks.push({ i, text }); edge = cx + half;
  });
  const at = (e: React.PointerEvent) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left - GL, i = Math.floor(px / band); return i >= 0 && i < n ? i : null; };
  const hp = hover ? periods[hover.i] : null;
  return (
    <div className="bars">
      {series.length > 1 && <div className="legend">{series.map(s => <span key={s.key}><i className="swatch" style={{ background: s.color }} />{s.label}</span>)}</div>}
      <div ref={ref} onPointerMove={e => { const i = at(e); setHover(i == null ? null : { i, cx: e.clientX, cy: e.clientY }); }} onPointerLeave={() => setHover(null)}
        onClick={onPick && (e => { const i = at(e as unknown as React.PointerEvent); if (i != null) onPick(periods[i], i); })} style={onPick ? { cursor: 'pointer' } : undefined}>
        {w > 0 && (
          <svg className="chart-svg" width={w} height={height} role="img" aria-label={label}>
            {y.ticks(4).map(v => <g key={v}><line className={v ? 'gridline' : 'baseline'} x1={GL} x2={GL + pw} y1={y(v)} y2={y(v)} /><text x={GL - 8} y={y(v)} dy="0.32em" textAnchor="end">{fmtCompact(v)}</text></g>)}
            {hover && <rect className="bars-over" x={GL + band * hover.i} y={T} width={band} height={ph} />}
            {periods.map((p, i) => {
              const x0 = GL + band * i + (band - bw) / 2, present = series.filter(s => (p.values[s.key] ?? 0) > 0);
              let acc = 0;
              return present.map((s, j) => {
                const v = p.values[s.key], y0 = y(acc), y1 = y(acc + v), last = j === present.length - 1;
                acc += v;
                const h = Math.max(0, y0 - y1 - (last ? 0 : gap));
                if (h <= 0) return null;
                const r = last ? Math.min(4, h, bw / 2) : 0, yt = y0 - h;
                return <path key={i + s.key} d={`M${x0},${y0}V${yt + r}Q${x0},${yt} ${x0 + r},${yt}H${x0 + bw - r}Q${x0 + bw},${yt} ${x0 + bw},${yt + r}V${y0}Z`} fill={s.color} />;
              });
            })}
            {ticks.map(k => <text key={k.i} x={GL + band * (k.i + 0.5)} y={height - 6} textAnchor="middle">{k.text}</text>)}
          </svg>
        )}
      </div>
      {hover && hp && (
        <div className="tip" style={{ left: hover.cx + 16 + 260 > innerWidth ? hover.cx - 236 : hover.cx + 16, top: Math.max(8, hover.cy - 30 - series.length * 22) }}>
          <div className="t-date">{hp.label}{series.length > 1 ? ` · ${fmt(totals[hover.i])} ${totals[hover.i] === 1 ? unit[0] : unit[1]}` : ''}</div>
          {series.length > 1
            ? [...series].reverse().filter(s => (hp.values[s.key] ?? 0) > 0).map(s => <div key={s.key} className="t-row"><span className="key" style={{ background: s.color }} /><b>{fmt(hp.values[s.key])}</b><span>{s.label}</span></div>)
            : <div className="t-row"><span className="key" style={{ background: series[0]?.color }} /><b>{fmt(totals[hover.i])}</b><span>{totals[hover.i] === 1 ? unit[0] : unit[1]}</span></div>}
        </div>
      )}
    </div>
  );
}
