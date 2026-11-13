// A few stretches of movement on a map, each a line from where it starts: one day's travel, or one route.
// On its own it is only the shapes, in true proportions with north up, and nothing leaves the computer; with the street map switched on it is drawn over streets.
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useWidth } from '../charts/useWidth.ts';
import { K_MAX, K_MIN, boxOf, fitBox, lengthText, mercX, mercY, metresPerPixel, niceLength, type MapView } from './geo.ts';
import { MapCredit, localTiles, tileLayer, type TileUrl } from './streets.tsx';

/** One stretch: its positions in order as [latitude, longitude], and the colour it is drawn in. A stretch that stayed in one place (`still`) is drawn as a dot.
 *  `tip` is what is said about it under the pointer. */
export interface MapPath { id: string; points: [number, number][]; color: string; still?: boolean; tip?: { title: string; rows: { value?: string; label: string }[] } }
/** A single position with no movement around it. */
export interface MapPoint { lat: number; lng: number; title?: string }
/** A ring with a name, such as home. With `fit` the first view makes room for it. */
export interface PathMark { lat: number; lng: number; label: string; fit?: boolean }

export interface PathMapProps {
  paths: MapPath[];
  points?: MapPoint[];
  marks?: PathMark[];
  /** The stretch to bring out; the others are dimmed. */
  focus?: string | null;
  onFocus?: (id: string | null) => void;
  height?: number;
  /** Draw over a street map. Off unless a person switched it on (see `useStreets`). */
  streets?: boolean;
  tileUrl?: TileUrl;
  /** Grey the street map, so the lines' own colours carry the meaning. */
  quiet?: boolean;
  /** What the map shows, for someone who cannot see it. */
  label: string;
}

export function PathMap({ paths, points = [], marks = [], focus = null, onFocus, height = 440, streets = false, tileUrl = localTiles, quiet = false, label }: PathMapProps) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const tilesRef = useRef<HTMLDivElement>(null);
  const world = useMemo(() => paths.map(p => ({ xs: p.points.map(q => mercX(q[1])), ys: p.points.map(q => mercY(q[0])) })), [paths]);
  const fitted = (): MapView | null => {
    const all: [number, number][] = [];
    for (const p of paths) for (const q of p.points) all.push(q);
    for (const q of points) all.push([q.lat, q.lng]);
    for (const m of marks) if (m.fit) all.push([m.lat, m.lng]);
    const box = boxOf(all);
    return box && w ? fitBox(box, w, height, { pad: 40, leastM: 300, kMax: 256 * 2 ** 19 }) : null;
  };
  const [moved, setMoved] = useState<MapView | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const [tip, setTip] = useState<{ cx: number; cy: number; path: MapPath } | null>(null);
  // a new set of stretches is a new map: forget where the last one was dragged to
  useEffect(() => { setMoved(null); setTip(null); }, [paths]);
  const view = moved ?? fitted();

  const layer = useRef<ReturnType<typeof tileLayer> | null>(null), url = useRef(tileUrl);
  url.current = tileUrl;
  useEffect(() => { layer.current = tileLayer(tilesRef.current!, (z, x, y) => url.current(z, x, y)); return () => { layer.current?.clear(); layer.current = null; }; }, []);
  useEffect(() => { if (streets && view && w) layer.current?.place(view, w, height, !drag); else layer.current?.clear(); }, [streets, view?.x, view?.y, view?.k, w, height, drag == null]);

  const X = (wx: number) => w / 2 + (wx - view!.x) * view!.k, Y = (wy: number) => height / 2 + (wy - view!.y) * view!.k;
  const zoom = (f: number) => view && setMoved({ ...view, k: Math.min(K_MAX, Math.max(K_MIN, view.k * f)) });
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!view || (e.target as HTMLElement).closest('button, a')) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the drag still works while the pointer stays over the map */ }
    setDrag({ x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }); setTip(null);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => { if (drag && view) setMoved({ k: view.k, x: drag.vx - (e.clientX - drag.x) / view.k, y: drag.vy - (e.clientY - drag.y) / view.k }); };
  // a plain scroll moves the page; the map zooms on a pinch, or a scroll with ⌘ or Ctrl held
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setMoved(v => { const cur = v ?? fitted(); return cur && { ...cur, k: Math.min(K_MAX, Math.max(K_MIN, cur.k * Math.exp(-e.deltaY * 0.01))) }; }); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  const mPerPx = view ? metresPerPixel(view) : 1, bar = niceLength(110 * mPerPx);
  const over = (p: MapPath) => (e: PointerEvent) => { if (drag) return; onFocus?.(p.id); if (p.tip) setTip({ cx: e.clientX, cy: e.clientY, path: p }); };
  const out = () => { onFocus?.(null); setTip(null); };

  return (
    <div className="map">
      <div ref={ref} className={`map-frame pannable${drag ? ' drag' : ''}`} style={{ height }} onPointerDown={down} onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        <div ref={tilesRef} className={`map-tiles${quiet ? ' quiet' : ''}`} />
        {view && w > 0 && (
          <svg className="map-paths" width={w} height={height} role="img" aria-label={label}>
            {marks.map((m, i) => <g key={i} className="map-mark"><circle className="under" cx={X(mercX(m.lng))} cy={Y(mercY(m.lat))} r={8} /><circle cx={X(mercX(m.lng))} cy={Y(mercY(m.lat))} r={8} /></g>)}
            {points.map((q, i) => <circle key={i} className="map-fix" cx={X(mercX(q.lng))} cy={Y(mercY(q.lat))} r={2.5}>{q.title && <title>{q.title}</title>}</circle>)}
            {paths.map((p, i) => {
              const g = world[i];
              if (!g || !g.xs.length) return null;
              const on = focus === p.id, dim = focus != null && !on, x0 = X(g.xs[0]), y0 = Y(g.ys[0]);
              const d = p.still || g.xs.length < 2 ? '' : g.xs.map((wx, j) => `${j ? 'L' : 'M'}${X(wx).toFixed(1)} ${Y(g.ys[j]).toFixed(1)}`).join('');
              return (
                <g key={p.id} tabIndex={0} opacity={dim ? 0.22 : 1} style={{ color: p.color }} onPointerMove={over(p)} onPointerLeave={out} onBlur={out}
                  onFocus={e => { onFocus?.(p.id); if (p.tip) { const r = e.currentTarget.getBoundingClientRect(); setTip({ cx: r.x, cy: r.y, path: p }); } }}>
                  {d ? <><path className="under" d={d} /><path className="line" d={d} strokeWidth={on ? 4.5 : 2.5} /><circle className="start" cx={x0} cy={y0} r={4} /><path className="hit" d={d} /></>
                    : <circle className="start" cx={x0} cy={y0} r={5.5} />}
                </g>
              );
            })}
            {/* names go on last, so a line never covers one */}
            {marks.map((m, i) => <g key={'n' + i} className="map-mark"><text x={X(mercX(m.lng)) + 13} y={Y(mercY(m.lat)) + 4}>{m.label}</text></g>)}
          </svg>
        )}
        <div className="map-zoom">
          <button onClick={() => zoom(2)} aria-label="Zoom in">+</button>
          <button onClick={() => zoom(0.5)} aria-label="Zoom out">−</button>
          <button onClick={() => setMoved(null)} disabled={!moved} aria-label="Fit everything" title="Fit everything">⤢</button>
        </div>
        {view && <div className="map-scale"><i style={{ width: bar / mPerPx }} /><span>{lengthText(bar)}</span></div>}
        {streets && <MapCredit />}
      </div>
      {tip?.path.tip && (
        <div className="tip" style={{ left: Math.min(tip.cx + 14, innerWidth - 300), top: Math.max(8, tip.cy - 24 - tip.path.tip.rows.length * 22) }}>
          <div className="t-date">{tip.path.tip.title}</div>
          {tip.path.tip.rows.map((r, i) => <div key={i} className="map-tiprow">{i === 0 && <i className="key" style={{ background: tip.path.color }} />}{r.value && <b>{r.value}</b>}<span>{r.label}</span></div>)}
        </div>
      )}
    </div>
  );
}
