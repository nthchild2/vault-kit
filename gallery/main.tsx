// The gallery: every shared component and chart on one site, with made-up data. It is the test that apps built on the kit match:
// if something looks right here in Daylight and in Night, it looks the same in every app.
import { StrictMode, useMemo, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/ui.css';
import './gallery.css';
import { Badge, DataBrowser, Delta, Icon, Lanes, PageHead, RangeBar, SearchField, Segmented, Shell, StatTile, ThemeButton, TraceChart, MiniChart, SLOTS, fmtDate, fmtNum, fmtShort, go, href, iso, t, toPoints, useRoute,
  type IconName, type LaneSpan, type NavGroup, type Period, type Route, type Series } from '../src/ui/index.ts';
import { TODAY, events, groupColor, installFakeVault, pages, quiet, rainfall, soil, spans, temperature, walks } from './fake.ts';

installFakeVault();
const fixed = new URLSearchParams(location.search).get('theme');
const theme = fixed === 'light' || fixed === 'dark' ? fixed : undefined;

const ICONS: IconName[] = ['home', 'trends', 'clock', 'bulb', 'moon', 'heart', 'flask', 'pill', 'scan', 'doc', 'user', 'search', 'sun', 'auto', 'alert', 'pulse', 'steps', 'scale', 'wind', 'visit', 'chevron', 'table', 'rings', 'mind', 'play'];
const NAV: NavGroup[] = [
  { label: null, items: [{ path: '/', label: 'Basics', icon: 'home' }, { path: '/charts', label: 'Charts', icon: 'trends' }, { path: '/data', label: 'Table browser', icon: 'table' }] },
  { label: 'Check', items: [{ path: '/both', label: 'Both themes', icon: 'auto' }, { path: '/custom', label: 'An icon of your own', icon: <Icon><path d="M4 18l6-12 4 8 2-4 4 8z" /></Icon> }] },
];
const LOOK: Record<string, { color: string; icon: IconName }> = { rain: { color: 'var(--s1)', icon: 'wind' }, pages: { color: 'var(--s7)', icon: 'doc' }, temp: { color: 'var(--s2)', icon: 'sun' }, walks: { color: 'var(--s3)', icon: 'steps' }, quiet: { color: 'var(--brand)', icon: 'trends' } };

function App() {
  const route = useRoute('/');
  const tools = <><SearchField label="Search the gallery" onSearch={q => go('/', { q })} />{!theme && <ThemeButton />}</>;
  return (
    <Shell brand={{ name: 'Gallery', mark: 'k', path: '/' }} nav={NAV} path={route.path} tools={tools} theme={theme}
      railCard={<><b>Made-up data</b>Nothing on these pages comes from a real vault.<a className="button" href={href('/both')}>See both themes</a></>}>
      {route.path === '/' && <Basics route={route} />}
      {route.path === '/charts' && <Charts />}
      {route.path === '/data' && <DataBrowser route={route} />}
      {route.path === '/both' && <Both route={route} />}
      {route.path === '/custom' && <div className="page"><PageHead title="An icon of your own" sub="An app can pass its own drawing to the rail, on the same 24 by 24 grid" /></div>}
    </Shell>
  );
}

const Block = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => <section className="surface"><header><h2>{title}</h2>{note && <span>{note}</span>}</header>{children}</section>;
const Swatch = ({ name }: { name: string }) => <span className="g-swatch"><i style={{ background: `var(${name})` }} />{name}</span>;

function Basics({ route }: { route: Route }) {
  const [seg, setSeg] = useState('week'), [pressed, setPressed] = useState(true), [open, setOpen] = useState(false);
  return (
    <div className="page">
      <PageHead title="Basics" sub={`Tokens, type, controls, surfaces and rows${route.q.get('q') ? ` · you searched for “${route.q.get('q')}”` : ''}`}>
        <Segmented label="Period" value={seg} options={[['week', 'Week'], ['month', 'Month'], ['year', 'Year']]} onChange={setSeg} />
      </PageHead>
      <Block title="Colour" note="tokens.css">
        <h3>Page, card and fill</h3><div className="g-row">{['--bg', '--card-solid', '--fill', '--fill-2', '--track', '--line-2'].map(n => <Swatch key={n} name={n} />)}</div>
        <h3>Text</h3><div className="g-row">{['--text', '--text-2', '--text-3'].map(n => <Swatch key={n} name={n} />)}</div>
        <h3>Brand</h3><div className="g-row">{['--brand', '--brand-2', '--brand-3', '--brand-text', '--brand-wash'].map(n => <Swatch key={n} name={n} />)}</div>
        <h3>Status: never used for a series</h3><div className="g-row">{['--ok', '--warn', '--bad'].map(n => <Swatch key={n} name={n} />)}</div>
        <h3>Series: a colour follows its measure</h3><div className="g-row">{SLOTS.map(s => <Swatch key={s} name={s.slice(4, -1)} />)}</div>
        <h3>Charts</h3><div className="g-row">{['--band', '--band-edge', '--div-lo', '--div-mid', '--div-hi'].map(n => <Swatch key={n} name={n} />)}</div>
      </Block>
      <div className="grid g2">
        <Block title="Type">
          <div className="stack">
            <h1>Page title</h1><h2>Section title</h2><h3>Small heading</h3>
            <p style={{ margin: 0 }}>Body text, with <b>emphasis</b>, a <a href={href('/charts')}>link</a> and figures that line up: <span className="num">1,204.50</span></p>
            <p className="muted small" style={{ margin: 0 }}>Small, quiet text for notes.</p>
            <div className="figure">72.4<small>units</small></div>
            <div className="g-row"><span className="caption"><Badge icon="trends" color="var(--s1)" />Caption with a badge</span><Badge icon="flask" color="var(--s5)" large /></div>
            <div className="g-row"><Delta diff={1.2} text="1.2 vs the week before" /><Delta diff={-3} text="3 vs the month before" tone="var(--s2)" /><Delta diff={0} text="no change" /><span className="tagline" style={{ ['--c' as string]: 'var(--s3)' }}>Tag</span></div>
          </div>
        </Block>
        <Block title="Icons" note={`${ICONS.length} in the set`}>
          <div className="g-icons">{ICONS.map(n => <span key={n}><Icon name={n} />{n}</span>)}</div>
        </Block>
      </div>
      <Block title="Controls">
        <div className="stack">
          <div className="toolbar"><a className="button" href={href('/')}>Main action</a><button className="button quiet">Quiet action</button><button className="iconbtn" aria-label="Icon button"><Icon name="bulb" /></button>
            <label className="field"><Icon name="search" /><input placeholder="A field" aria-label="A field" /></label></div>
          <div className="toolbar"><button className="chipbtn">Chip button</button><button className="chipbtn" aria-pressed={pressed} onClick={() => setPressed(p => !p)}>Pressed</button><button className="chipbtn ghost">Ghost</button><button className="chipbtn" disabled>Disabled</button>
            <select className="chipbtn" aria-label="A choice"><option>A choice</option><option>Another</option></select><input className="textfield" placeholder="A text field" aria-label="A text field" /></div>
          <div className="toolbar"><span className="chip">A chip<button aria-label="Remove">×</button></span><span className="chip-soft">Soft chip</span>
            <span className="pill high">▲ High</span><span className="pill low">▼ Low</span><span className="pill ok">✓ In range</span><span className="pill follow">Follow up</span><span className="pill reported">Reported</span>
            <span className="legend"><span><i className="swatch" style={{ background: 'var(--s1)' }} />Legend entry</span><span><i className="dot" style={{ background: 'var(--s2)' }} />Dot</span><span><i className="key" style={{ background: 'var(--s3)' }} />Line key</span></span></div>
        </div>
      </Block>
      <div className="grid split">
        <Block title="Rows" note="open one">
          <div className="stack">
            <button className="rowlink" aria-expanded={open} onClick={() => setOpen(o => !o)}><Badge icon="doc" color="var(--s7)" large /><span><b>A row that opens</b><p>Two lines of what it holds. The rest shows when the row is open, so a long explanation never crowds the list it sits in.</p></span><em>›</em></button>
            {open && <div className="rowmore"><span>More about this row.</span><span className="ask">The one thing to do next.</span></div>}
            <a className="rowlink" href={href('/charts')}><Badge icon="trends" color="var(--s1)" large /><span><b>A row that links</b><p>It goes to the charts.</p></span><em>›</em></a>
            <div className="pillrow"><i style={{ background: 'var(--s3)' }} /><b>A pill row</b><span>since March</span></div>
            <div className="pillrow"><i style={{ background: 'var(--s4)' }} /><b>Another</b><span>last week</span></div>
          </div>
        </Block>
        <Block title="Facts">
          <div className="kv-row"><span>First record</span><span className="kv-right">3 Jan 2021</span></div>
          <div className="kv-row"><span>Latest record</span><span className="kv-right">{fmtDate(TODAY)}</span></div>
          <div className="kv-row"><span>Sources</span><span className="kv-right"><span className="chip-soft">Notebook</span></span></div>
          <div className="statline" style={{ marginTop: 16 }}><div><span className="caption">Rows</span><b>12,480</b></div><div><span className="caption">Tables</span><b>4</b></div></div>
        </Block>
      </div>
      <Block title="Table" note="numbers to the right, text to the left">
        <div className="table-wrap"><table>
          <thead><tr><th>Bed</th><th>Planted</th><th className="num">Area, m²</th><th className="num">Yield, kg</th></tr></thead>
          <tbody>{[['Far bed', '2026-03-14', 12.5, 31.2], ['Near bed', '2026-03-20', 9, 18.75], ['Greenhouse', '2026-02-02', 7.2, 44]].map(r => <tr key={r[0]}><td>{r[0]}</td><td>{fmtDate(r[1] as string)}</td><td className="num">{fmtNum(r[2] as number, 1)}</td><td className="num">{fmtNum(r[3] as number, 1)}</td></tr>)}</tbody>
        </table></div>
        <p className="empty">An empty state reads like this.</p>
      </Block>
    </div>
  );
}

function Charts() {
  const [period, setPeriod] = useState<Period>('quarter');
  const [smoothing, setSmoothing] = useState('7'), [band, setBand] = useState(false), [highlight, setHighlight] = useState<LaneSpan | null>(null);
  const [win, setWin] = useState<[number, number] | null>(null);
  const [ids, setIds] = useState(['temp', 'rain', 'soil']);
  const all: Series[] = [temperature, rainfall, soil, pages];
  const colors = { temp: SLOTS[1], rain: SLOTS[0], soil: SLOTS[2], pages: SLOTS[6] };
  const today = t(TODAY), from = win ? win[0] : today - 365 * 864e5, to = win ? win[1] : today + 3 * 864e5;
  const rows = useMemo(() => ({ title: 'Going on in this period', spans, events, eventsLabel: 'Weather, deliveries and visits', color: groupColor, remember: 'gallery.spans' }), []);
  const trace = toPoints(temperature).slice(-120).map(p => ({ date: p.date, v: p.v }));
  return (
    <div className="page">
      <PageHead title="Charts" sub="Stat tiles, small and large line charts, a range bar and lanes">
        <Segmented label="Period" value={period} options={[['week', '7 days'], ['month', '30 days'], ['quarter', '3 months'], ['year', '12 months']]} onChange={setPeriod} />
      </PageHead>
      <div className="cols-4">
        {[temperature, pages, walks, quiet].map(s => <StatTile key={s.id} s={s} today={TODAY} period={period} look={LOOK[s.id]} link={() => href('/charts')} />)}
      </div>
      <div className="grid g2">
        <section className="surface" style={{ ['--c' as string]: 'var(--s2)' }}>
          <header><h2>Trace</h2><span>one measure at reading size</span></header>
          <TraceChart points={trace} label="Greenhouse temperature, last 120 readings" fmt={v => `${fmtNum(v, 1)} °C`} dateFmt={fmtShort} />
        </section>
        <section className="surface" style={{ ['--c' as string]: 'var(--s1)' }}>
          <header><h2>Small charts</h2><span>a line, and one bar per day</span></header>
          <div className="stat" style={{ padding: 0, background: 'none' }}><MiniChart points={trace.slice(-40)} kind="line" label="Temperature, 40 readings" fmt={v => `${fmtNum(v, 1)} °C`} dateFmt={fmtShort} /></div>
          <div className="stat" style={{ padding: 0, background: 'none' }}><MiniChart points={toPoints(walks).map(p => ({ date: p.date, v: p.v }))} kind="bars" label="Walks, one bar per day" fmt={v => `${fmtNum(v, 1)} km`} dateFmt={fmtShort} /></div>
        </section>
      </div>
      <Block title="Range bar" note="a value against its range, with a glyph and a word beside the colour">
        {[['In range', 6.6, 6, 7, 'var(--ok)', '✓ In range'], ['Above', 7.6, 6, 7, 'var(--bad)', '▲ High'], ['Below', 5.2, 6, 7, 'var(--warn)', '▼ Low'], ['Only an upper limit', 3.1, null, 5, 'var(--ok)', '✓ In range']].map(r => (
          <div key={r[0] as string} className="kv-row"><span style={{ flex: '0 0 170px' }}>{r[0]}</span><span className="num" style={{ flex: '0 0 50px', textAlign: 'right' }}>{fmtNum(r[1] as number, 1)}</span>
            <span style={{ flex: 1 }}><RangeBar value={r[1] as number} lo={r[2] as number | null} hi={r[3] as number | null} tone={r[4] as string} /></span><span className={`pill ${r[5] === '▲ High' ? 'high' : r[5] === '▼ Low' ? 'low' : 'ok'}`} style={{ flex: '0 0 92px', justifyContent: 'center' }}>{r[5]}</span></div>
        ))}
      </Block>
      <section className="surface workbar">
        <div className="toolbar">{all.map(s => <button key={s.id} className="chipbtn" aria-pressed={ids.includes(s.id)} onClick={() => setIds(x => (x.includes(s.id) ? x.filter(k => k !== s.id) : [...x, s.id]))}>{s.label}</button>)}</div>
        <div className="toolbar">
          <Segmented label="Readings" value={smoothing} options={[['1', 'Daily only'], ['7', '+ 7-day average'], ['30', '+ 30-day average']]} onChange={setSmoothing} />
          <button className="chipbtn" aria-pressed={band} onClick={() => setBand(b => !b)}>Daily low–high</button>
          {win && <button className="chipbtn" onClick={() => setWin(null)}>Whole year</button>}
        </div>
      </section>
      <section className="surface" style={{ padding: '20px 10px 14px' }}>
        <Lanes series={all.filter(s => ids.includes(s.id))} colors={colors} from={from} to={to} today={today} smoothing={+smoothing} showRange={band} spans={rows} highlight={highlight} onHighlight={setHighlight}
          onZoom={(a, b) => setWin(Number.isNaN(a) ? null : [a, b])} onRemove={id => setIds(x => x.filter(k => k !== id))} />
        <p className="muted small" style={{ padding: '6px 52px 0', margin: 0 }}>{fmtDate(iso(from))} – {fmtDate(iso(Math.min(to, today)))} · drag across a lane to zoom, double-click to go back{highlight ? ` · shaded: ${highlight.name}` : ''}</p>
      </section>
      <Block title="The same as a table" note="every chart has one">
        <div className="table-wrap" style={{ maxHeight: 260, overflow: 'auto' }}><table>
          <thead><tr><th>Date</th><th className="num">Soil acidity (pH)</th><th className="num">Range</th><th>Flag</th></tr></thead>
          <tbody>{toPoints(soil).reverse().map(p => <tr key={p.date}><td>{fmtDate(p.date)}</td><td className="num">{fmtNum(p.v, 1)}</td><td className="num">{p.lo}–{p.hi}</td><td>{p.flag === 'high' ? <span className="pill high">▲ High</span> : p.flag === 'low' ? <span className="pill low">▼ Low</span> : ''}</td></tr>)}</tbody>
        </table></div>
      </Block>
    </div>
  );
}

/** Daylight and Night side by side: the same page twice, each held to one theme. */
function Both({ route }: { route: Route }) {
  const page = route.q.get('page') ?? '/';
  return (
    <div className="page">
      <PageHead title="Both themes" sub="The same page in Daylight and in Night. Each is chosen, not inverted from the other.">
        <Segmented label="Page" value={page} options={[['/', 'Basics'], ['/charts', 'Charts'], ['/data', 'Table browser']]} onChange={p => go('/both', { page: p }, true)} />
      </PageHead>
      <div className="g-both">
        {(['light', 'dark'] as const).map(th => <iframe key={th + page} title={th === 'light' ? 'Daylight' : 'Night'} src={`${location.pathname}?theme=${th}#${page}`} />)}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
