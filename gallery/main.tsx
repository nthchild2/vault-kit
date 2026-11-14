// The gallery: every shared component and chart on one site, with made-up data. It is the test that apps built on the kit match:
// if something looks right here in Daylight and in Night, it looks the same in every app.
import { StrictMode, useMemo, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/ui.css';
import './gallery.css';
import { Badge, DataBrowser, Delta, HeatKey, HeatMap, Icon, Lanes, PageHead, PathMap, PeriodBars, RangeBar, RankList, SearchField, Segmented, Shell, StatTile, StreetsButton, ThemeButton, TraceChart, MiniChart, YearGrid, SLOTS, fmtDate, fmtNum, fmtShort, go, href, iso, t, toPoints, useRoute, useStreets,
  type IconName, type LaneSpan, type NavGroup, type Period, type Route, type Series } from '../src/ui/index.ts';
import { EVERYWHERE, HOME, KINDS, NEAR, TODAY, byHour, dayPaths, dayPoints, events, fakeTiles, groupColor, heatLines, heatMarks, heatPoints, installFakeVault, monthly, pages, perMonth, perYear, quiet, rainfall, ranked, soil, spans, temperature, walks, yearDays } from './fake.ts';

installFakeVault();
const fixed = new URLSearchParams(location.search).get('theme');
const theme = fixed === 'light' || fixed === 'dark' ? fixed : undefined;

const ICONS: IconName[] = ['home', 'trends', 'clock', 'bulb', 'moon', 'heart', 'flask', 'pill', 'scan', 'doc', 'user', 'search', 'sun', 'auto', 'alert', 'pulse', 'steps', 'scale', 'wind', 'visit', 'chevron', 'table', 'rings', 'mind', 'play'];
const NAV: NavGroup[] = [
  { label: null, items: [{ path: '/', label: 'Basics', icon: 'home' }, { path: '/charts', label: 'Charts', icon: 'trends' }, { path: '/counts', label: 'Counts and lists', icon: 'visit' }, { path: '/maps', label: 'Maps', icon: 'rings' }, { path: '/data', label: 'Table browser', icon: 'table' }] },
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
      {route.path === '/counts' && <Counts />}
      {route.path === '/maps' && <Maps />}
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
      <Block title="Facts in a line" note="chips, a split bar, a label">
        <div className="stack">
          <div className="factchips"><span className="factchip">Beds: <b>4</b></span><span className="factchip">Last watered: <b>{fmtDate(TODAY)}</b></span><span className="factchip">Rain this month: <b>42 mm</b></span></div>
          <div className="stackbar" role="img" aria-label="Time in the garden: 50% weeding, 30% watering, 20% harvesting">
            <i style={{ flex: 50, background: 'var(--s1)' }} /><i style={{ flex: 30, background: 'var(--s3)' }} /><i style={{ flex: 20, background: 'var(--s4)' }} />
          </div>
          <div className="legend"><span><i className="swatch" style={{ background: 'var(--s1)' }} />Weeding 50%</span><span><i className="swatch" style={{ background: 'var(--s3)' }} />Watering 30%</span><span><i className="swatch" style={{ background: 'var(--s4)' }} />Harvesting 20%</span></div>
          <span className="rowlabel"><Badge icon="steps" color="var(--s3)" />A label with its badge</span>
        </div>
      </Block>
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

/** Counts per period as bars, a year as a grid of days, ranked lists, and lanes whose values each stand for a month. */
function Counts() {
  const [picked, setPicked] = useState<string | null>(null);
  const [kind, setKind] = useState('all');
  const colors = { 'm-letters': 'var(--s1)', 'm-photos': 'var(--s2)' };
  const from = t('2021-12-01'), to = t('2026-01-15');
  return (
    <div className="page">
      <PageHead title="Counts and lists" sub="Bars per period, a year of days, ranked lists, and lanes by the month" />
      <Block title="Bars per period, stacked" note="a colour follows what it stands for">
        <PeriodBars periods={perYear} series={KINDS} label="Made-up records per year, by kind" />
      </Block>
      <Block title="Bars per period, one series" note={picked ? `picked: ${picked}` : 'click a bar'}>
        <PeriodBars periods={perMonth} series={[KINDS[0]]} height={200} unit={['letter', 'letters']} label="Made-up letters per month" onPick={p => setPicked(p.label)} />
      </Block>
      <section className="surface">
        <div className="surface-head"><h2>A year of days</h2><Segmented label="Colour" value={kind} options={[['all', 'Everything'], ['letters', 'Letters'], ['photos', 'Photos']]} onChange={setKind} /></div>
        <YearGrid year={2025} days={yearDays} color={kind === 'all' ? undefined : KINDS.find(k => k.key === kind)!.color} onPick={setPicked} />
      </section>
      <div className="grid g2">
        <Block title="Ranked list" note="largest first"><RankList rows={ranked} color="var(--s3)" label="Made-up harvests, largest first" /></Block>
        <Block title="Ranked list in a fixed order" note="hours of the day"><RankList rows={byHour} color="var(--text-3)" label="Made-up activity by hour of the day" /></Block>
      </div>
      <section className="surface" style={{ padding: '20px 10px 14px' }}>
        <div className="surface-head" style={{ padding: '0 14px' }}><h2>Lanes by the month</h2><span>each value stands for a month; a missing month breaks the line</span></div>
        <Lanes series={monthly} colors={colors} from={from} to={to} today={to} smoothing={1} showRange={false} period="month" onZoom={() => {}} onRemove={() => {}} />
      </section>
    </div>
  );
}

/** All movement as heat, and one day's stretches, over nothing or over a street map. The streets here are drawn on the page; nothing is fetched. */
function Maps() {
  const [streets, setStreets] = useStreets('gallery.streets');
  const [area, setArea] = useState('near'), [year, setYear] = useState(''), [focus, setFocus] = useState<string | null>(null), [picked, setPicked] = useState('');
  const lines = useMemo(() => heatLines.filter(l => !year || String(l.year) === year), [year]);
  return (
    <div className="page">
      <PageHead title="Maps" sub="A made-up island. The street map is off until switched on, and here it is drawn on the page.">
        <StreetsButton on={streets} onChange={setStreets} />
      </PageHead>
      <section className="surface">
        <div className="surface-head"><h2>All movement, as heat</h2>
          <div className="toolbar">
            <Segmented label="Show" value={area} options={[['near', 'Around home'], ['all', 'Everything']]} onChange={setArea} />
            <Segmented label="Period" value={year} options={[['', 'All of it'], ['2023', '2023'], ['2024', '2024'], ['2025', '2025']]} onChange={setYear} />
          </div>
        </div>
        <HeatMap lines={lines} points={heatPoints} marks={heatMarks} fit={area === 'near' ? NEAR : EVERYWHERE} streets={streets} tileUrl={fakeTiles} label="Made-up walks, coloured by how often each street was walked"
          spot={(lat, lng, mpp) => (mpp > 60 ? null : { title: 'Around here', rows: [{ value: `${Math.abs(lat - HOME.lat) < 0.004 && Math.abs(lng - HOME.lng) < 0.006 ? 'Near' : 'Away from'}`, label: 'home' }, { label: 'Click to pick this spot' }], pick: () => setPicked(`${lat.toFixed(4)}, ${lng.toFixed(4)}`) })} />
        <HeatKey caption="Times a spot was walked" />
        {picked && <p className="muted small" style={{ margin: '8px 0 0' }}>Picked: {picked}</p>}
      </section>
      <section className="surface">
        <div className="surface-head"><h2>One day's stretches</h2><span>hover a line or a row and they light up together</span></div>
        <div className="grid split">
          <PathMap paths={dayPaths} points={dayPoints} marks={[{ ...HOME, label: 'Home', fit: true }]} focus={focus} onFocus={setFocus} streets={streets} tileUrl={fakeTiles} quiet label="Four made-up stretches of one day" />
          <div className="table-wrap"><table>
            <thead><tr><th>Starts</th><th className="num">Length</th><th>Moving</th></tr></thead>
            <tbody>{dayPaths.map(p => <tr key={p.id} onPointerEnter={() => setFocus(p.id)} onPointerLeave={() => setFocus(null)} style={focus === p.id ? { background: 'var(--fill)' } : undefined}>
              <td><span className="legend"><span><i className="dot" style={{ background: p.color }} />{p.tip!.title.slice(0, 5)}</span></span></td><td className="num">{p.still ? '–' : p.tip!.rows[0].value}</td><td>{p.tip!.rows[0].label}</td></tr>)}</tbody>
          </table></div>
        </div>
      </section>
    </div>
  );
}

/** Daylight and Night side by side: the same page twice, each held to one theme. */
function Both({ route }: { route: Route }) {
  const page = route.q.get('page') ?? '/';
  return (
    <div className="page">
      <PageHead title="Both themes" sub="The same page in Daylight and in Night. Each is chosen, not inverted from the other.">
        <Segmented label="Page" value={page} options={[['/', 'Basics'], ['/charts', 'Charts'], ['/counts', 'Counts and lists'], ['/maps', 'Maps'], ['/data', 'Table browser']]} onChange={p => go('/both', { page: p }, true)} />
      </PageHead>
      <div className="g-both">
        {(['light', 'dark'] as const).map(th => <iframe key={th + page} title={th === 'light' ? 'Daylight' : 'Night'} src={`${location.pathname}?theme=${th}#${page}`} />)}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
