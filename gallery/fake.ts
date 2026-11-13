// Made-up data for the gallery. Nothing here comes from a real vault: the numbers are drawn from a fixed seed, so the page looks the same every time.
import type { LaneEvent, LaneSpan, Series } from '../src/ui/index.ts';

const DAYMS = 864e5;
export const TODAY = '2026-06-30';
const day = (back: number) => new Date(Date.UTC(2026, 5, 30) - back * DAYMS).toISOString().slice(0, 10);
function seeded(seed: number) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

function daily(id: string, label: string, group: string, unit: string, agg: 'sum' | 'mean', days: number, make: (i: number, r: () => number) => number | null, decimals = 0): Series {
  const r = seeded(id.length * 7919 + days), rows: Series['rows'] = [];
  for (let i = days; i >= 0; i--) { const v = make(days - i, r); if (v != null) rows.push([day(i), +v.toFixed(decimals), +(v * 0.92).toFixed(decimals), +(v * 1.09).toFixed(decimals), 1]); }
  return { id, label, group, unit, kind: 'daily', agg, source: 'Made up for the gallery', decimals, first: rows[0][0], last: rows[rows.length - 1][0], n: rows.length, rows };
}

export const rainfall = daily('rain', 'Rain collected', 'Garden', 'mm', 'sum', 400, (i, r) => (r() < 0.45 ? null : Math.max(0.2, 2 + r() * 14 + 6 * Math.sin(i / 58))), 1);
export const pages = daily('pages', 'Pages read', 'Reading', 'pages', 'sum', 400, (i, r) => Math.max(0, 24 + 14 * Math.sin(i / 23) + (r() - 0.5) * 22));
export const temperature = daily('temp', 'Greenhouse temperature', 'Garden', '°C', 'mean', 400, (i, r) => (i > 180 && i < 215 ? null : 19 + 6 * Math.sin(i / 60) + (r() - 0.5) * 3), 1);
export const walks = daily('walks', 'Walks', 'Outdoors', 'km', 'sum', 30, (_i, r) => (r() < 0.2 ? null : 1 + r() * 6), 1);
export const quiet: Series = { ...daily('quiet', 'Kiln firings', 'Workshop', 'firings', 'sum', 400, (i, r) => (i < 320 && r() < 0.03 ? 1 : null)), rows: [] as Series['rows'] };

/** Single dated results with a range, some outside it. */
export const soil: Series = (() => {
  const r = seeded(4242), rows: Series['rows'] = [];
  for (let k = 0; k < 11; k++) { const v = +(6.1 + (r() - 0.35) * 1.6).toFixed(1), lo = k < 6 ? 6.0 : 6.2, hi = k < 6 ? 7.0 : 7.2; rows.push([day(390 - k * 37), v, lo, hi, v > hi ? 'high' : v < lo ? 'low' : null, null, null]); }
  return { id: 'soil', label: 'Soil acidity', group: 'Garden', unit: 'pH', kind: 'points', agg: 'mean', source: 'Made up for the gallery', decimals: 1, first: rows[0][0] as string, last: rows[rows.length - 1][0] as string, n: rows.length, rows };
})();

export const spans: LaneSpan[] = [
  { name: 'Raised beds', group: 'Building', start: day(380), end: day(300), note: 'From the notebook' },
  { name: 'Greenhouse heater', group: 'Equipment', start: day(250), end: null, note: 'From the receipt' },
  { name: 'Drip watering', group: 'Equipment', start: day(140), end: day(60), outlined: true, note: 'From memory' },
  { name: 'New compost', group: 'Soil', start: day(200), point: true, note: 'From the notebook' },
  { name: 'Lime added', group: 'Soil', start: day(90), point: true, outlined: true, note: 'From memory' },
  { name: 'Shed roof', start: day(120), end: day(100), note: 'From the notebook' },
];
export const events: LaneEvent[] = [
  { date: day(330), title: 'First frost', note: 'Weather' }, { date: day(210), title: 'Hail', note: 'Weather' }, { date: day(75), title: 'Seed order arrived', note: 'Delivery' }, { date: day(20), title: 'Open garden day', note: 'Visit' },
];
/** A colour per group, worked out from the name alone so it never depends on which other groups are on screen. */
export const groupColor = (g: string | null) => (g == null ? 'var(--text-3)' : `var(--s${(([...g].reduce((h, c) => (h * 33) ^ c.charCodeAt(0), 5381) >>> 0) % 7) + 1})`);

/* ── a made-up vault for the table browser: the two routes the browser asks, answered on the page ── */
type Cell = string | number | null | { t: string; n: number } | { b: number };
const cols = (...names: [string, string][]) => names.map(([name, type]) => ({ name, type, blob: type === 'BLOB' }));
const r = seeded(99);
const tables = [
  { name: 'readings', kind: 'table' as const, columns: cols(['id', 'INTEGER'], ['day', 'TEXT'], ['measure', 'TEXT'], ['value', 'REAL'], ['recorded_utc', 'INTEGER']), time: 'day', onScreen: true,
    data: Array.from({ length: 236 }, (_, i): Cell[] => [i + 1, day(235 - i), ['Rain collected', 'Pages read', 'Greenhouse temperature'][i % 3], +(r() * 30).toFixed(1), 1750000000 + i * 86400]) },
  { name: 'notebook', kind: 'table' as const, columns: cols(['id', 'INTEGER'], ['date', 'TEXT'], ['title', 'TEXT'], ['text', 'TEXT'], ['tags', 'TEXT'], ['photo', 'BLOB']), time: 'date', onScreen: false,
    data: Array.from({ length: 42 }, (_, i): Cell[] => [i + 1, day(400 - i * 9), `Entry ${i + 1}`, 'Planted out the second row of beans and tied in the tomatoes. The far bed still drains badly after rain, so the next job is to lift it and add grit before anything else goes in. '.repeat(1 + (i % 3)), JSON.stringify({ tags: ['garden', i % 2 ? 'beans' : 'tomatoes'], weather: 'dry' }), i % 5 ? null : { b: 180000 + i * 3100 }]) },
  { name: 'places', kind: 'table' as const, columns: cols(['name', 'TEXT'], ['kind', 'TEXT'], ['area_m2', 'REAL']), time: null, onScreen: true,
    data: [['Far bed', 'bed', 12.5], ['Near bed', 'bed', 9], ['Greenhouse', 'glass', 7.2], ['Shed', 'building', 5.8], ['Pond', 'water', null]] as Cell[][] },
  { name: 'recent_readings', kind: 'view' as const, columns: cols(['day', 'TEXT'], ['measure', 'TEXT'], ['value', 'REAL']), time: 'day', onScreen: true, data: [] as Cell[][] },
];
tables[3].data = tables[0].data.slice(-30).map(x => [x[1], x[2], x[3]]);
const describe = (t: typeof tables[number]) => { const k = t.time ? t.columns.findIndex(c => c.name === t.time) : -1, d = k < 0 ? [] : t.data.map(x => String(x[k])).sort(); return { name: t.name, kind: t.kind, rows: t.data.length, columns: t.columns, time: t.time, first: d[0] ?? null, last: d[d.length - 1] ?? null, onScreen: t.onScreen }; };

/** Answers "/api/data" and "/api/data/rows" from the made-up tables, the way the server core's data.ts would. Everything else goes to the real `fetch`. */
export function installFakeVault() {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
    if (!u.pathname.startsWith('/api/data')) return real(input, init);
    const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } });
    if (u.pathname === '/api/data') return json(tables.map(describe));
    const q = u.searchParams, t = tables.find(x => x.name === q.get('t'));
    if (!t) return json({ missing: true });
    const full = q.get('full') === '1', text = (q.get('q') ?? '').toLowerCase(), sort = t.columns.findIndex(c => c.name === q.get('sort'));
    let rows = t.data.filter(x => !text || x.some(c => typeof c !== 'object' && String(c).toLowerCase().includes(text)));
    if (sort >= 0) rows = [...rows].sort((a, b) => (a[sort]! < b[sort]! ? -1 : a[sort]! > b[sort]! ? 1 : 0) * (q.get('dir') === 'desc' ? -1 : 1));
    const offset = Number(q.get('offset')) || 0, limit = full ? 1 : Number(q.get('limit')) || 100;
    const clip = (c: Cell): Cell => (typeof c === 'string' && !full && c.length > 160 ? { t: c.slice(0, 160), n: c.length } : c);
    return json({ table: describe(t), total: rows.length, offset, rows: rows.slice(offset, offset + limit).map(x => x.map(clip)) });
  };
}

/* ── counts per period, a year of days, and ranked lists ── */
import type { BarPeriod, GeoLine, GeoPoint, MapMark, MapPath, RankRow, TileUrl } from '../src/ui/index.ts';

export const KINDS = [{ key: 'letters', label: 'Letters', color: 'var(--s1)' }, { key: 'photos', label: 'Photos', color: 'var(--s2)' }, { key: 'notes', label: 'Notes', color: 'var(--s3)' }];
export const perYear: BarPeriod[] = (() => {
  const r = seeded(77);
  return Array.from({ length: 14 }, (_, i) => ({ label: String(2013 + i), values: { letters: Math.round(300 + i * 90 + r() * 400), photos: i < 3 ? 0 : Math.round(r() * 900 + i * 60), notes: i < 6 ? 0 : Math.round(r() * 260) } }));
})();
export const perMonth: BarPeriod[] = (() => {
  const r = seeded(78), MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Array.from({ length: 78 }, (_, i) => { const y = 2020 + Math.floor(i / 12), m = i % 12; return { label: `${MON[m]} ${y}`, tick: m === 0 ? String(y) : undefined, values: { letters: i > 30 && i < 36 ? 0 : Math.round(20 + 30 * Math.sin(i / 7) ** 2 + r() * 40) } }; });
})();
export const yearDays: [string, number][] = (() => {
  const r = seeded(79), out: [string, number][] = [];
  for (let ms = Date.UTC(2025, 0, 1), i = 0; ms <= Date.UTC(2025, 11, 31); ms += DAYMS, i++) { if (r() < 0.22 || (i > 200 && i < 216)) continue; out.push([new Date(ms).toISOString().slice(0, 10), Math.round(1 + r() ** 3 * 120 + (i % 7 > 4 ? 30 : 0))]); }
  return out;
})();
export const ranked: RankRow[] = [['Tomatoes', 412], ['Runner beans', 388], ['Courgettes', 251], ['Lettuce', 190], ['Beetroot', 122], ['Leeks', 87], ['Chard', 61], ['Radishes', 44], ['Fennel', 12], ['Something with a very long name that has to be cut short to fit its column', 9]].map(([label, n]) => ({ label: label as string, n: n as number }));
export const byHour: RankRow[] = Array.from({ length: 24 }, (_, h) => ({ label: `${String(h).padStart(2, '0')}:00`, n: Math.round(40 + 900 * Math.exp(-((h - 10) ** 2) / 18) + 600 * Math.exp(-((h - 19) ** 2) / 8)) }));

/** Two measures that have one value a month, for the lanes. */
export const monthly: Series[] = (() => {
  const r = seeded(80), mk = (id: string, label: string, unit: string, f: (i: number) => number | null): Series => {
    const rows: Series['rows'] = [];
    for (let i = 0; i < 48; i++) { const v = f(i); if (v != null) rows.push([`${2022 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}-01`, Math.round(v), null, null, 1]); }
    return { id, label, group: 'Made up', unit, kind: 'daily', agg: 'sum', source: 'Made up for the gallery', decimals: 0, first: rows[0][0], last: rows[rows.length - 1][0], n: rows.length, rows };
  };
  return [mk('m-letters', 'Letters written', 'letters', i => 20 + 14 * Math.sin(i / 5) + r() * 12), mk('m-photos', 'Photos taken', 'photos', i => (i > 17 && i < 22 ? null : 200 + 150 * Math.cos(i / 6) + r() * 90))];
})();

/* ── a made-up place for the maps: an island that does not exist, in the middle of the Atlantic ── */
export const HOME = { lat: 45.0, lng: -30.0 };
const there = (north: number, east: number): [number, number] => [HOME.lat + north / 111320, HOME.lng + east / (111320 * Math.cos((HOME.lat * Math.PI) / 180))];
/** A walk from home along a grid of streets to one of a few places, and sometimes back: the same streets are walked many times, a few only once. */
function walk(r: () => number, to: [number, number], wobble: number): [number, number][] {
  const out: [number, number][] = [], steps = 40;
  const corner: [number, number] = r() < 0.5 ? [to[0], 0] : [0, to[1]];   // go north first, or east first
  for (const [a, b] of [[[0, 0], corner], [corner, to]] as [[number, number], [number, number]][]) for (let i = 0; i <= steps; i++) out.push(there(a[0] + ((b[0] - a[0]) * i) / steps + (r() - 0.5) * wobble, a[1] + ((b[1] - a[1]) * i) / steps + (r() - 0.5) * wobble));
  return out;
}
const DESTS: [number, number][] = [[900, 1400], [-700, 600], [1500, -400], [300, 2600], [-1800, -1500], [2400, 2200]];
export const heatLines: (GeoLine & { year: number })[] = (() => {
  const r = seeded(81), out: (GeoLine & { year: number })[] = [];
  for (let i = 0; i < 150; i++) { const d = DESTS[i < 70 ? 0 : i < 110 ? 1 : i < 135 ? 2 : i < 145 ? 3 : i < 149 ? 4 : 5], w = walk(r, d, 9); out.push({ lat: w.map(q => q[0]), lng: w.map(q => q[1]), year: 2023 + (i % 3) }); }
  // one trip far away
  const far = Array.from({ length: 60 }, (_, i) => there(40000 + i * 90 + r() * 20, 65000 + Math.sin(i / 6) * 900));
  out.push({ lat: far.map(q => q[0]), lng: far.map(q => q[1]), year: 2024 });
  return out;
})();
export const heatPoints: GeoPoint[] = [[400, -900], [-300, 1900], [1250, 800]].map(([n, e]) => { const q = there(n, e); return { lat: q[0], lng: q[1] }; });
export const heatMarks: MapMark[] = [
  { ...HOME, label: 'Home', nearerThan: 60 },
  { lat: there(1000, 800)[0], lng: there(1000, 800)[1], label: 'Harbour town · 150 walks', box: [there(-1900, 0)[0], there(0, -1600)[1], there(2500, 0)[0], there(0, 2700)[1]], fartherThan: 150 },
  { lat: there(42700, 65000)[0], lng: there(42700, 65000)[1], label: 'Lighthouse · 1 day', box: [there(40000, 0)[0], there(0, 64100)[1], there(45400, 0)[0], there(0, 65900)[1]], fartherThan: 150 },
];
export const NEAR: [number, number, number, number] = [there(-2100, 0)[0], there(0, -1800)[1], there(2700, 0)[0], there(0, 2900)[1]];
export const EVERYWHERE: [number, number, number, number] = [there(-2100, 0)[0], there(0, -1800)[1], there(45400, 0)[0], there(0, 65900)[1]];
export const dayPaths: MapPath[] = (() => {
  const r = seeded(82), back = (p: [number, number][]) => [...p].reverse();
  const a = walk(r, DESTS[0], 5), b = walk(r, DESTS[3], 5), still: [number, number][] = [there(300, 2600), there(304, 2603)];
  return [
    { id: 'a', points: a, color: 'var(--s7)', tip: { title: '07:40 to 08:05', rows: [{ value: '2.3 km', label: 'walking' }, { value: '25 min', label: 'at 5.5 km/h' }] } },
    { id: 'b', points: b, color: 'var(--s4)', tip: { title: '12:10 to 12:31', rows: [{ value: '2.9 km', label: 'cycling' }, { value: '21 min', label: 'at 8.3 km/h' }] } },
    { id: 'c', points: still, color: 'var(--s4)', still: true, tip: { title: '12:31 to 14:02', rows: [{ value: '1.5 h', label: 'in one place' }] } },
    { id: 'd', points: back(b), color: 'var(--s2)', tip: { title: '18:20 to 18:44', rows: [{ value: '2.9 km', label: 'cycling' }, { value: '24 min', label: 'at 7.3 km/h' }] } },
  ];
})();
export const dayPoints = [{ ...heatPoints[0], title: 'Single position at 10:12' }];

/** Made-up street-map squares, drawn on the page: a grid of pale streets. The real ones come from the app's own server; the gallery asks nobody. */
export const fakeTiles: TileUrl = (z, x, y) => {
  const lines = [32, 96, 160, 224].map(v => `<path d="M0 ${v}H256M${v} 0V256" stroke="#fff" stroke-width="${v === 96 ? 9 : 5}"/>`).join('');
  const park = (x + y) % 3 === 0 ? '<rect x="104" y="104" width="52" height="52" fill="#cfe6c4"/>' : '', water = (x * 7 + y * 3) % 11 === 0 ? '<rect x="168" y="40" width="52" height="52" fill="#b9d9f0"/>' : '';
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#ecebe4"/>${park}${water}${lines}<text x="8" y="20" font-size="10" fill="#a09f97" font-family="sans-serif">${z}/${x}/${y}</text></svg>`)}`;
};
