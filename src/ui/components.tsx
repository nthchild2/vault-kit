// The building blocks of the Night and Daylight design. Screens are composed from these and from ui.css; nothing here knows about any one vault's data.
import { createContext, useContext } from 'react';
import { Icon, type IconName } from './icons.tsx';

const vars = (o: Record<string, string>) => o as React.CSSProperties;

/** An icon on a tint of its own colour. */
export const Badge = ({ icon, color, large }: { icon: IconName; color: string; large?: boolean }) => <span className={`badge${large ? ' lg' : ''}`} style={vars({ '--c': color })}><Icon name={icon} /></span>;

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="segmented" role="group" aria-label={label}>{options.map(([k, l]) => <button key={k} aria-pressed={value === k} onClick={() => onChange(k)}>{l}</button>)}</div>;
}

/** How a figure moved against the period before it. An arrow and a number: the direction is not judged good or bad. */
export function Delta({ diff, text, tone }: { diff: number; text: string; tone?: string }) {
  return <span className="delta" style={tone ? vars({ '--d': tone }) : undefined}><span aria-hidden>{diff > 0 ? '▲' : diff < 0 ? '▼' : '•'}</span>{text}</span>;
}

/** Where a value sits against its range: the green stretch is the range, the dot is the value. Either end of the range may be missing. */
export function RangeBar({ value, lo, hi, tone }: { value: number; lo: number | null; hi: number | null; tone: string }) {
  const a = lo ?? 0, b = hi ?? (Math.max(value, a) * 1.6 || 1), span = b - a || Math.abs(b) || 1;
  let d0 = Math.min(a, value) - span * 0.35, d1 = Math.max(b, value) + span * 0.35;
  if (a >= 0) d0 = Math.max(0, d0);
  d1 = Math.min(d1, b + span * 2.6); d0 = Math.max(d0, a - span * 2.6);
  const pct = (v: number) => Math.min(98, Math.max(2, ((v - d0) / (d1 - d0)) * 100));
  const left = lo == null ? 0 : pct(a), right = hi == null ? 100 : pct(b);
  return <div className="range" style={vars({ '--d': tone })}><span className="ok" style={{ left: `${left}%`, width: `${Math.max(2, right - left)}%` }} /><span className="dot" style={{ left: `${pct(value)}%` }} /></div>;
}

/** What the top bar always carries (search, theme, profile). The shell provides it; each screen's header shows it after its own controls. */
export const ToolsContext = createContext<React.ReactNode>(null);

/** A screen's header: its title, one line of facts, its own controls, then the shared tools. */
export function PageHead({ title, sub, children, className }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  const tools = useContext(ToolsContext);
  return (
    <div className={`topbar${className ? ' ' + className : ''}`}>
      <div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>
      <div className="tools">{children}{tools}</div>
    </div>
  );
}
