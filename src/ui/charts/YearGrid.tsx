// A year as a grid of days: weeks run left to right, Monday at the top, and each day is tinted by how much was recorded on it.
// The five tints split the days that have anything into fifths, so one very busy day does not wash out the rest.
import { useMemo, useRef, useState } from 'react';
import { useWidth } from './useWidth.ts';

const DAYMS = 864e5, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const long = (ms: number) => { const d = new Date(ms); return `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const whole = (n: number) => n.toLocaleString('en-US');

/** `days` are [date, count] for the days that have something. `color` is the colour of what is counted; `unit` names it, singular and plural. `onPick` makes a day something to open. */
export function YearGrid({ year, days, color = 'var(--brand)', unit = ['record', 'records'], onPick, label }: {
  year: number | string; days: [string, number][]; color?: string; unit?: [string, string]; onPick?: (date: string) => void; label?: string;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const grid = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<{ t: number; cx: number; cy: number } | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const { counts, cuts } = useMemo(() => {
    const counts = new Map(days), vals = days.map(d => d[1]).filter(v => v > 0).sort((a, b) => a - b);
    const q = (f: number) => (vals.length ? vals[Math.min(vals.length - 1, Math.floor(f * vals.length))] : 0);
    return { counts, cuts: [q(0.2), q(0.4), q(0.6), q(0.8)] };
  }, [days]);
  const level = (n: number) => (!n ? 0 : n <= cuts[0] ? 1 : n <= cuts[1] ? 2 : n <= cuts[2] ? 3 : n <= cuts[3] ? 4 : 5);
  const start = Date.UTC(+year, 0, 1), end = Date.UTC(+year, 11, 31), dow = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7;
  const cols = Math.ceil((dow(start) + (end - start) / DAYMS + 1) / 7);
  const size = Math.max(11, Math.min(17, Math.floor((w - 34) / cols) - 2)), step = size + 2, L = 30, T = 18, W = L + cols * step, H = T + 7 * step;
  const all: number[] = [];
  for (let ms = start; ms <= end; ms += DAYMS) all.push(ms);
  const here = cursor != null && cursor >= start && cursor <= end ? cursor : start;
  const key = (e: React.KeyboardEvent) => {
    const by = e.key === 'ArrowLeft' ? -7 : e.key === 'ArrowRight' ? 7 : e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (e.key === 'Enter' && onPick) { onPick(iso(here)); return; }
    if (!by) return;
    e.preventDefault();
    const next = Math.min(end, Math.max(start, here + by * DAYMS));
    setCursor(next);
    const r = grid.current?.querySelector(`[data-t="${next}"]`)?.getBoundingClientRect();
    if (r) setHover({ t: next, cx: r.x + r.width, cy: r.y });
  };
  const months: { col: number; text: string }[] = [];
  for (let m = 0; m < 12; m++) { const first = Date.UTC(+year, m, 1); months.push({ col: Math.floor((dow(start) + (first - start) / DAYMS) / 7), text: MON[m] }); }
  const n = hover ? counts.get(iso(hover.t)) ?? 0 : 0;
  return (
    <div className="yeargrid" style={{ ['--c' as string]: color }}>
      <div ref={ref} className="yeargrid-scroll">
        {w > 0 && (
          <svg ref={grid} className="chart-svg" width={W} height={H} role="img" tabIndex={0} aria-label={label ?? `Each day of ${year}, tinted by how much was recorded. Arrow keys move from day to day${onPick ? ', Enter opens one' : ''}.`}
            onKeyDown={key} onBlur={() => { setCursor(null); setHover(null); }} onPointerLeave={() => setHover(null)}>
            {['Mon', 'Wed', 'Fri'].map((d, i) => <text key={d} x={0} y={T + i * 2 * step + size - 2}>{d}</text>)}
            {months.filter(m => m.col < cols).map(m => <text key={m.text} x={L + m.col * step} y={11}>{m.text}</text>)}
            {all.map(ms => {
              const c = counts.get(iso(ms)) ?? 0, col = Math.floor((dow(start) + (ms - start) / DAYMS) / 7);
              return <rect key={ms} data-t={ms} className={`l${level(c)}${cursor === ms ? ' on' : ''}`} x={L + col * step} y={T + dow(ms) * step} width={size} height={size} rx={3}
                onPointerMove={e => setHover({ t: ms, cx: e.clientX, cy: e.clientY })} onClick={onPick && (() => onPick(iso(ms)))} style={onPick ? { cursor: 'pointer' } : undefined} />;
            })}
          </svg>
        )}
      </div>
      <div className="legend yeargrid-key">
        <span>Fewer</span>
        <span className="yeargrid-steps">{[0, 1, 2, 3, 4, 5].map(i => <i key={i} className={`swatch l${i}`} title={i === 0 ? 'none' : i === 5 ? `more than ${whole(cuts[3])}` : `up to ${whole(cuts[i - 1])}`} />)}</span>
        <span>More</span>
        {days.length > 0 && <span className="muted">top fifth: more than {whole(cuts[3])} a day</span>}
      </div>
      {hover && (
        <div className="tip" style={{ left: Math.min(hover.cx + 14, innerWidth - 220), top: Math.max(8, hover.cy - 62) }}>
          <div className="t-date">{long(hover.t)}</div>
          <div className="t-row"><span className={`swatch l${level(n)}`} style={{ ['--c' as string]: color }} /><b>{whole(n)}</b><span>{n === 1 ? unit[0] : unit[1]}</span></div>
        </div>
      )}
    </div>
  );
}
