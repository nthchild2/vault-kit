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
