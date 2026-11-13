// The table browser: every table and view a vault holds, and any page of any one of them. It knows nothing of what a table means,
// so whatever a vault holds can be looked at whether or not a screen has been built for it. It reads the two routes of the server core's data.ts.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useApi } from './lib/api.ts';
import { fmtDate } from './lib/format.ts';
import { go, href, type Route } from './lib/router.ts';
import { PageHead, Segmented } from './components.tsx';

interface Column { name: string; type: string; blob: boolean }
/** `db` is given when the vault has several databases; `onScreen` when the app says which tables its screens read; `hidden` and `about` when the app keeps columns off the screen or says what a table holds. */
interface Table { name: string; kind: 'table' | 'view'; rows: number | null; columns: Column[]; time: string | null; first: string | null; last: string | null; onScreen?: boolean; db?: string; hidden?: string[]; about?: string }
type Cell = string | number | null | { t: string; n: number } | { b: number };
interface Page { missing?: boolean; table: Table; total: number; offset: number; rows: Cell[][] }
type Show = 'all' | 'table' | 'view' | 'unseen';
/** Where the browser lives in the app, which routes it asks, and what the app calls each database. */
interface Place { path: string; api: string; title: string; names: Record<string, string> }
const PlaceContext = createContext<Place>({ path: '/data', api: '/api/data', title: 'All data', names: {} });

const PAGE = 100;
const count = (n: number | null) => (n == null ? '–' : n.toLocaleString('en-US'));
const covers = (a: string | null, b: string | null) => (!a ? '' : a === b || !b ? fmtDate(a) : `${fmtDate(a)} – ${fmtDate(b)}`);
const bytes = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : b >= 1e3 ? `${Math.round(b / 1e3)} kB` : `${b} B`);
/** A view repeats a table that may already be on a screen, so only tables are marked as unseen. */
const unseen = (t: Table) => t.kind === 'table' && t.onScreen === false;
const same = (t: Table, name: string | null, db: string | null) => t.name === name && (!db || t.db === db);
const at = (t: Table): Record<string, string> => (t.db ? { t: t.name, db: t.db } : { t: t.name });

/** Every table and view in the vault, and any page of any one of them. `path` is the screen's own route and `api` the route that lists the tables; rows are asked from `api` + "/rows".
 *  `names` gives a database a plainer name than the one it is opened under; any database not in it keeps its own. */
export function DataBrowser({ route, path = '/data', api = '/api/data', title = 'All data', names = {} }: { route: Route; path?: string; api?: string; title?: string; names?: Record<string, string> }) {
  const { data: tables } = useApi<Table[]>(api);
  const name = route.q.get('t');
  if (!tables) return <><PageHead title={title} /><p className="muted">Counting every table…</p></>;
  const table = name ? tables.find(t => same(t, name, route.q.get('db'))) : undefined;
  if (name && !table) return <div className="page"><PageHead title={title} /><section className="surface empty">There is no table called {name}. <a href={href(path)}>See every table</a></section></div>;
  return <PlaceContext value={{ path, api, title, names }}>{table ? <Rows table={table} route={route} /> : <Tables tables={tables} route={route} />}</PlaceContext>;
}

function Tables({ tables, route }: { tables: Table[]; route: Route }) {
  const { path, title, names } = useContext(PlaceContext);
  const show = (route.q.get('show') as Show) || 'all', db = route.q.get('db');
  const [find, setFind] = useState('');
  const f = find.trim().toLowerCase();
  const dbs = [...new Set(tables.map(t => t.db).filter((d): d is string => !!d))];
  const tracked = tables.some(t => t.onScreen != null);
  const list = tables.filter(t => (!db || t.db === db) && (show === 'all' || (show === 'unseen' ? unseen(t) : t.kind === show)) && (!f || t.name.toLowerCase().includes(f) || t.columns.some(c => c.name.toLowerCase().includes(f))));
  const real = tables.filter(t => t.kind === 'table');
  const total = real.reduce((s, t) => s + (t.rows ?? 0), 0);
  const most = Math.log10(Math.max(10, ...tables.map(t => t.rows ?? 0)));
  return (
    <div className="page">
      <PageHead title={title} sub={`${real.length} tables · ${tables.length - real.length} views${dbs.length > 1 ? ` · ${dbs.length} databases` : ''}`} />
      <section className="surface">
        <div className="statline">
          <div><span className="caption">Rows</span><b>{count(total)}</b></div>
          <div><span className="caption">Tables</span><b>{real.length}</b></div>
          <div><span className="caption">Views</span><b>{tables.length - real.length}</b></div>
          {tracked && <div><span className="caption">Not on any screen</span><b>{tables.filter(unseen).length}</b></div>}
        </div>
      </section>
      <section className="surface workbar">
        <input className="textfield" type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="Find a table or a column" aria-label="Find a table or a column" style={{ width: 260 }} />
        {dbs.length > 1 && <Segmented label="Database" value={db ?? ''} options={[['', 'All'], ...dbs.map(d => [d, names[d] ?? d] as [string, string])]} onChange={d => go(path, { db: d || undefined, show: show === 'all' ? undefined : show }, true)} />}
        <Segmented label="Show" value={show} options={[['all', 'All'], ['table', 'Tables'], ['view', 'Views'], ...(tracked ? [['unseen', 'Not on any screen'] as [Show, string]] : [])]} onChange={s => go(path, { db: db ?? undefined, show: s === 'all' ? undefined : s }, true)} />
      </section>
      <section className="surface">
        <div className="data-head"><span>Table</span><span className="r">Rows</span><span>Covers</span><span /></div>
        {list.map(t => (
          <a key={(t.db ?? '') + '/' + t.name} className="data-row" href={href(path, at(t))}>
            <span className="what"><b>{t.name}</b>{t.kind === 'view' && <em>view</em>}{dbs.length > 1 && <em>{names[t.db ?? ''] ?? t.db}</em>}<span className="cols">{t.about ? `${t.about} · ` : ''}{t.columns.map(c => c.name).join(' · ')}</span></span>
            <span className="n">{count(t.rows)}<i style={{ width: `${t.rows ? Math.max(4, (Math.log10(t.rows + 1) / most) * 100) : 0}%` }} /></span>
            <span className="when">{covers(t.first, t.last)}</span>
            {unseen(t) ? <span className="data-tag">Not on any screen</span> : <span />}
          </a>
        ))}
        {list.length === 0 && <p className="empty">No table or column matches.</p>}
      </section>
    </div>
  );
}

function Rows({ table, route }: { table: Table; route: Route }) {
  const { path, api, title, names } = useContext(PlaceContext);
  const offset = Math.max(0, Number(route.q.get('o')) || 0);
  const sort = route.q.get('sort') ?? '', dir = route.q.get('dir') === 'desc' ? 'desc' : 'asc', q = route.q.get('q') ?? '';
  const [typed, setTyped] = useState(q);
  const [open, setOpen] = useState<number | null>(null);
  const to = (next: { o?: number; sort?: string; dir?: string; q?: string }, replace = false) => {
    const s = { o: offset, sort, dir, q, ...next };
    go(path, { ...at(table), o: s.o ? String(s.o) : undefined, sort: s.sort || undefined, dir: s.sort && s.dir === 'desc' ? 'desc' : undefined, q: s.q || undefined }, replace);
  };
  // the filter is applied a moment after typing stops, since it reads the whole table
  useEffect(() => { if (typed === q) return; const id = setTimeout(() => to({ q: typed, o: 0 }, true), 350); return () => clearTimeout(id); }, [typed]);
  useEffect(() => { setTyped(q); }, [table.name, q]);
  const query = (extra: Record<string, string>) => api + '/rows?' + new URLSearchParams({ ...at(table), ...(sort ? { sort, dir } : {}), ...(q ? { q } : {}), ...extra }).toString();
  const { data, loading } = useApi<Page>(query({ offset: String(offset), limit: String(PAGE) }));
  const page = data && !data.missing && data.table.name === table.name && data.table.db === table.db ? data : undefined;
  const total = page?.total ?? table.rows ?? 0;
  const last = Math.max(0, Math.floor((total - 1) / PAGE) * PAGE);
  const numeric = table.columns.map((c, i) => /INT|REAL|NUM|DOUBLE|FLOAT/.test(c.type) || (!c.type && !!page?.rows.length && page.rows.every(r => r[i] == null || typeof r[i] === 'number')));
  return (
    <div className="page">
      <PageHead title={table.name} sub={[table.db && (names[table.db] ?? table.db), table.kind === 'view' ? 'View' : 'Table', `${count(table.rows)} rows`, `${table.columns.length} columns`, covers(table.first, table.last), table.hidden?.length ? `not shown: ${table.hidden.join(', ')}` : ''].filter(Boolean).join(' · ')}>
        <a className="chipbtn" href={href(path)}>{`‹ ${title}`}</a>
      </PageHead>
      {table.about && <p className="muted" style={{ margin: '-10px 0 0' }}>{table.about}</p>}
      <section className="surface workbar">
        <input className="textfield" type="search" value={typed} onChange={e => setTyped(e.target.value)} placeholder="Rows containing…" aria-label="Show rows containing" style={{ width: 260 }} />
        <div className="pager" aria-live="polite">
          <span>{total === 0 ? 'No rows' : `${count(offset + 1)}–${count(Math.min(offset + PAGE, total))} of ${count(total)}`}{q && table.rows != null ? ` · filtered from ${count(table.rows)}` : ''}</span>
          <button className="chipbtn" disabled={offset === 0} onClick={() => to({ o: 0 })} aria-label="First page">«</button>
          <button className="chipbtn" disabled={offset === 0} onClick={() => to({ o: Math.max(0, offset - PAGE) })}>‹ Previous</button>
          <button className="chipbtn" disabled={offset >= last} onClick={() => to({ o: offset + PAGE })}>Next ›</button>
          <button className="chipbtn" disabled={offset >= last} onClick={() => to({ o: last })} aria-label="Last page">»</button>
        </div>
      </section>
      <section className="surface" style={{ padding: '10px 12px 12px' }}>
        <div className="table-wrap datatable" style={{ opacity: loading && page ? 0.55 : 1 }}>
          <table>
            <thead><tr>
              <th className="num">#</th>
              {table.columns.map((c, i) => (
                <th key={c.name} className={numeric[i] ? 'num' : undefined} aria-sort={sort === c.name ? (dir === 'desc' ? 'descending' : 'ascending') : undefined}>
                  <button onClick={() => to(sort !== c.name ? { sort: c.name, dir: 'asc', o: 0 } : dir === 'asc' ? { dir: 'desc', o: 0 } : { sort: '', o: 0 })} title={c.type || undefined}>
                    {c.name}<span aria-hidden>{sort === c.name ? (dir === 'desc' ? '▼' : '▲') : ''}</span>
                  </button>
                </th>
              ))}
            </tr></thead>
            <tbody>
              {page?.rows.map((r, k) => (
                <tr key={k} onClick={() => setOpen(page.offset + k)}>
                  <td className="num nil">{count(page.offset + k + 1)}</td>
                  {r.map((x, i) => <td key={i} className={x == null ? 'nil' : numeric[i] && typeof x !== 'object' ? 'num' : undefined}>{shown(x)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {!page && <p className="empty">Loading…</p>}
          {page && page.rows.length === 0 && <p className="empty">No rows{q ? ' contain that' : ''}.</p>}
        </div>
      </section>
      {open != null && <RowPanel table={table} at={open} total={total} url={query({ offset: String(open), full: '1' })} onClose={() => setOpen(null)} onMove={setOpen} />}
    </div>
  );
}

const shown = (x: Cell) => (x == null ? '–' : typeof x === 'object' ? ('b' in x ? `binary · ${bytes(x.b)}` : x.t + '…') : String(x));

/** One row with every column in full. */
function RowPanel({ table, at, total, url, onClose, onMove }: { table: Table; at: number; total: number; url: string; onClose: () => void; onMove: (k: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { data } = useApi<Page>(url);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  const row = data && !data.missing && data.offset === at ? data.rows[0] : undefined;
  return (
    <dialog ref={ref} className="panel" aria-labelledby="row-title" onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="panel-body" style={{ position: 'relative' }}>
        <button className="chipbtn ghost panel-close" onClick={() => ref.current?.close()} aria-label="Close">✕</button>
        <div>
          <div className="small muted">{table.name}</div>
          <h2 id="row-title" style={{ fontSize: 21, marginTop: 2 }}>Row {count(at + 1)} of {count(total)}</h2>
        </div>
        {!row ? <p className="muted">Loading…</p> : (
          <dl className="row-kv">
            {table.columns.map((c, i) => <Field key={c.name} column={c} value={row[i]} />)}
          </dl>
        )}
        <div className="pager">
          <button className="chipbtn" disabled={at === 0} onClick={() => onMove(at - 1)}>‹ Previous row</button>
          <button className="chipbtn" disabled={at >= total - 1} onClick={() => onMove(at + 1)}>Next row ›</button>
        </div>
      </div>
    </dialog>
  );
}

function Field({ column, value }: { column: Column; value: Cell }) {
  let body: ReactNode;
  if (value == null) body = <span className="muted">–</span>;
  else if (typeof value === 'object') body = 'b' in value ? `binary · ${bytes(value.b)}` : value.t;
  else {
    const s = String(value);
    let pretty: string | null = null;
    if (typeof value === 'string' && /^[[{]/.test(s)) { try { pretty = JSON.stringify(JSON.parse(s), null, 2); } catch { /* not JSON: shown as it is */ } }
    // a universal time is a count of seconds; the same instant is written out beside it
    const instant = /_utc$/.test(column.name) && typeof value === 'number' && value > 0 ? new Date(value * 1000).toISOString().replace('T', ' ').replace(/(\.000)?Z$/, ' UTC') : null;
    body = pretty ? <div className="doctext">{pretty}</div> : <>{s}{instant && <span className="muted"> · {instant}</span>}</>;
  }
  return <><dt>{column.name}</dt><dd>{body}</dd></>;
}
