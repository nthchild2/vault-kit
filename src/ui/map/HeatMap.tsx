// All movement on one map, as heat: every line adds a little to the pixels it crosses, and the total is turned into a colour,
// so a spot passed once and a spot passed a hundred times can be told apart. It can be dragged and zoomed, and drawn over a street map.
import { useEffect, useRef, useState } from 'react';
import { K_MAX, K_MIN, fitBox, latOf, lengthText, lngOf, mercX, mercY, metresPerPixel, niceLength, type GeoBox, type MapView } from './geo.ts';
import { MapCredit, localTiles, tileLayer, type TileUrl } from './streets.tsx';

/** One unbroken line of movement, as latitudes and longitudes of the same length. Keep the same object between renders: its place on the map is worked out once. */
export interface GeoLine { lat: ArrayLike<number>; lng: ArrayLike<number> }
export interface GeoPoint { lat: number; lng: number }
/** A ring with a name. With a `box` the ring is as large as the box. `fartherThan` and `nearerThan` say at which scales it shows, in metres per pixel:
 *  a region is named from far away, a single place only once the map is close enough. */
export interface MapMark { lat: number; lng: number; label: string; box?: GeoBox; fartherThan?: number; nearerThan?: number }
/** What is said about the spot under the pointer, and what a click on it does. */
export interface MapSpot { title: string; rows: { value?: string; label: string }[]; pick?: () => void }

export interface HeatMapProps {
  lines: GeoLine[];
  /** Single positions with no movement around them. */
  points?: GeoPoint[];
  marks?: MapMark[];
  /** The box the map shows first, and again whenever a different box is given. */
  fit: GeoBox;
  /** A view to open on instead of `fit`, such as the one `onView` last reported. */
  initialView?: MapView | null;
  onView?: (view: MapView) => void;
  height?: number;
  /** Draw over a street map. Off unless a person switched it on (see `useStreets`). */
  streets?: boolean;
  tileUrl?: TileUrl;
  /** Names the spot under the pointer, given where it is and how many metres one pixel covers. */
  spot?: (lat: number, lng: number, metresPerPixel: number) => MapSpot | null;
  /** What the map shows, for someone who cannot see it. */
  label: string;
}

/* ── heat: how many separate passes went over a pixel, on a stretched (log) scale ── */
const HEAT_STEP = 2;   // each pass adds this much to a pixel, so 255 holds about 127 passes
const heatT = (v: number) => Math.log(1 + v) / Math.log(255), HEAT_T0 = heatT(1);
/** Where a number of passes sits along the heat ramp, from 0 to 1. */
export const heatPos = (passes: number) => Math.min(1, Math.max(0, (heatT(passes * HEAT_STEP) - HEAT_T0) / (1 - HEAT_T0)));
function heatLUT(ramp: string): Uint8ClampedArray {
  let stops = ramp.split(',').map(s => s.trim()).filter(s => /^#[0-9a-f]{6}$/i.test(s)).map(h => [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)));
  if (stops.length < 2) stops = [[136, 136, 136], [17, 17, 17]];
  const lut = new Uint8ClampedArray(1024);
  for (let v = 1; v < 256; v++) {
    const x = Math.min(0.9999, Math.max(0, (heatT(v) - HEAT_T0) / (1 - HEAT_T0))) * (stops.length - 1), i = Math.floor(x), f = x - i;
    lut.set([0, 1, 2].map(j => stops[i][j] + (stops[i + 1][j] - stops[i][j]) * f).concat(v === 1 ? 150 : v === 2 ? 225 : 255), v * 4);
  }
  return lut;
}

/** The key to the heat colours: the ramp with a few pass counts marked on it. `caption` says what is being counted. */
export function HeatKey({ caption }: { caption: string }) {
  const marks: [number, string][] = [[1, 'once'], [5, '5'], [25, '25'], [125, '125 or more']];
  return (
    <div className="map-heatkey">
      <span>{caption}</span>
      <div><i /><div>{marks.map(([n, text], i) => <span key={n} style={{ left: `${(heatPos(n) * 100).toFixed(1)}%`, transform: i === 0 ? 'none' : i === marks.length - 1 ? 'translateX(-100%)' : undefined }}>{text}</span>)}</div></div>
    </div>
  );
}

interface World { xs: Float64Array; ys: Float64Array; box: [number, number, number, number] }
const worlds = new WeakMap<GeoLine, World>();
function worldOf(l: GeoLine): World {
  let w = worlds.get(l);
  if (!w) {
    const n = Math.min(l.lat.length, l.lng.length), xs = new Float64Array(n), ys = new Float64Array(n), box: World['box'] = [1, 1, 0, 0];
    for (let i = 0; i < n; i++) { const X = mercX(l.lng[i]), Y = mercY(l.lat[i]); xs[i] = X; ys[i] = Y; if (X < box[0]) box[0] = X; if (Y < box[1]) box[1] = Y; if (X > box[2]) box[2] = X; if (Y > box[3]) box[3] = Y; }
    worlds.set(l, (w = { xs, ys, box }));
  }
  return w;
}

export function HeatMap(p: HeatMapProps) {
  const height = p.height ?? 480;
  const cvRef = useRef<HTMLCanvasElement>(null), tilesRef = useRef<HTMLDivElement>(null), barRef = useRef<HTMLElement>(null), barTextRef = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<{ cx: number; cy: number; spot: MapSpot } | null>(null);
  const live = useRef(p);
  live.current = p;
  const ctl = useRef<{ schedule: () => void; fit: (box: GeoBox) => void; zoom: (f: number) => void } | null>(null);

  useEffect(() => {
    const cv = cvRef.current!, ctx = cv.getContext('2d')!, H = height;
    const tiles = tileLayer(tilesRef.current!, (z, x, y) => (live.current.tileUrl ?? localTiles)(z, x, y));
    const heatCv = document.createElement('canvas'), hctx = heatCv.getContext('2d', { willReadFrequently: true })!;
    // A full drawing takes a moment, so while the map is being dragged or zoomed the last finished picture is moved and stretched instead (quick),
    // and the full drawing follows as soon as the movement pauses.
    const snapCv = document.createElement('canvas'), sctx = snapCv.getContext('2d')!;
    let W = 0, view: MapView | null = live.current.initialView ? { ...live.current.initialView } : null, fitTo: GeoBox | null = view ? null : live.current.fit;
    let raf = 0, idle = 0, wantFull = true, snapView: MapView | null = null, lut: Uint8ClampedArray | null = null, lutOf = '';
    let drag: { x: number; y: number; moved: number } | null = null;
    const off = new AbortController(), on = { signal: off.signal };

    const frame = () => { raf = 0; if (!view || !W) return; if (wantFull || !snapView) { wantFull = false; draw(); } else quickDraw(); };
    const schedule = (quick = false) => {
      if (!view) return;
      live.current.onView?.({ ...view });
      if (quick) { clearTimeout(idle); idle = window.setTimeout(() => { wantFull = true; if (!raf) raf = requestAnimationFrame(frame); }, 140); } else wantFull = true;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    function scaleBar(v: MapView) {
      const mPerPx = metresPerPixel(v), len = niceLength(110 * mPerPx);
      if (barRef.current) barRef.current.style.width = `${len / mPerPx}px`;
      if (barTextRef.current) barTextRef.current.textContent = lengthText(len);
    }
    function quickDraw() {
      const v = view!, s = snapView!, dpr = devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const z = v.k / s.k, cx = W / 2 + (s.x - v.x) * v.k, cy = H / 2 + (s.y - v.y) * v.k;   // where the finished picture's centre is now, and how much bigger
      ctx.drawImage(snapCv, cx - (W / 2) * z, cy - (H / 2) * z, W * z, H * z);
      if (live.current.streets) tiles.place(v, W, H, false);
      scaleBar(v);
    }
    function draw() {
      const v = view!, { lines, points = [], marks = [], streets } = live.current, dpr = devicePixelRatio || 1, k = v.k, mPerPx = metresPerPixel(v);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const css = getComputedStyle(cv), pal = { ink: css.getPropertyValue('--text').trim(), surface: css.getPropertyValue('--card-solid').trim(), ramp: css.getPropertyValue('--map-heat') };
      const x0 = v.x - W / 2 / k, x1 = v.x + W / 2 / k, y0 = v.y - H / 2 / k, y1 = v.y + H / 2 / k;
      if (streets) tiles.place(v, W, H, true); else tiles.clear();
      if (pal.ramp !== lutOf || !lut) { lut = heatLUT(pal.ramp); lutOf = pal.ramp; }
      if (heatCv.width !== W || heatCv.height !== H) { heatCv.width = W; heatCv.height = H; }
      hctx.globalCompositeOperation = 'source-over'; hctx.fillStyle = '#000'; hctx.fillRect(0, 0, W, H);
      hctx.globalCompositeOperation = 'lighter'; hctx.strokeStyle = hctx.fillStyle = `rgb(${HEAT_STEP},${HEAT_STEP},${HEAT_STEP})`; hctx.lineJoin = hctx.lineCap = 'round';
      hctx.lineWidth = Math.min(22, Math.max(3, 14 / mPerPx));   // at least 14 m wide on the ground, so two passes along one street land on each other
      for (const line of lines) {
        const l = worldOf(line);
        if (l.box[2] < x0 || l.box[0] > x1 || l.box[3] < y0 || l.box[1] > y1) continue;
        hctx.beginPath();
        for (let i = 0; i < l.xs.length; i++) { const X = W / 2 + (l.xs[i] - v.x) * k, Y = H / 2 + (l.ys[i] - v.y) * k; if (i) hctx.lineTo(X, Y); else hctx.moveTo(X, Y); }
        hctx.stroke();
      }
      for (const q of points) { const X = W / 2 + (mercX(q.lng) - v.x) * k, Y = H / 2 + (mercY(q.lat) - v.y) * k; if (X >= 0 && X <= W && Y >= 0 && Y <= H) hctx.fillRect(X - 1.5, Y - 1.5, 3, 3); }
      const img = hctx.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = d[i]; if (!n) { d[i + 3] = 0; continue; } const j = n << 2; d[i] = lut[j]; d[i + 1] = lut[j + 1]; d[i + 2] = lut[j + 2]; d[i + 3] = lut[j + 3]; }
      hctx.putImageData(img, 0, 0);
      ctx.drawImage(heatCv, 0, 0, W, H);
      // rings first, then each name goes where it fits: right, left, above or below its ring
      ctx.font = `600 11.5px ${css.fontFamily}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
      const shown: { X: number; Y: number; r: number; text: string }[] = [];
      for (const m of marks) {
        if ((m.fartherThan != null && mPerPx <= m.fartherThan) || (m.nearerThan != null && mPerPx > m.nearerThan)) continue;
        const X = W / 2 + (mercX(m.lng) - v.x) * k, Y = H / 2 + (mercY(m.lat) - v.y) * k;
        if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
        const r = m.box ? Math.max(9, Math.max((mercX(m.box[3]) - mercX(m.box[1])) * k, (mercY(m.box[0]) - mercY(m.box[2])) * k) / 2 + 5) : 7;
        shown.push({ X, Y, r, text: m.label });
      }
      const taken = [[0, H - 34, 200, H], [W - 200, H - 26, W, H], [W - 56, 0, W, 96]].concat(shown.map(q => [q.X - q.r - 2, q.Y - q.r - 2, q.X + q.r + 2, q.Y + q.r + 2]));   // scale, credit, zoom buttons, rings
      for (const q of shown) { ctx.beginPath(); ctx.arc(q.X, q.Y, q.r, 0, Math.PI * 2); ctx.lineWidth = 3.5; ctx.strokeStyle = pal.surface; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = pal.ink; ctx.stroke(); }
      for (const q of shown) {
        const tw = ctx.measureText(q.text).width;
        for (const [lx, ly, align] of [[q.X + q.r + 6, q.Y, 'left'], [q.X - q.r - 6, q.Y, 'right'], [q.X, q.Y - q.r - 10, 'center'], [q.X, q.Y + q.r + 10, 'center']] as [number, number, CanvasTextAlign][]) {
          const lx0 = align === 'left' ? lx : align === 'right' ? lx - tw : lx - tw / 2, b = [lx0 - 3, ly - 8, lx0 + tw + 3, ly + 8];
          if (b[0] < 4 || b[2] > W - 4 || b[1] < 4 || b[3] > H - 4 || taken.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
          taken.push(b); ctx.textAlign = align;
          ctx.lineWidth = 3.5; ctx.strokeStyle = pal.surface; ctx.strokeText(q.text, lx, ly); ctx.fillStyle = pal.ink; ctx.fillText(q.text, lx, ly);
          break;
        }
      }
      if (snapCv.width !== cv.width || snapCv.height !== cv.height) { snapCv.width = cv.width; snapCv.height = cv.height; }
      sctx.clearRect(0, 0, snapCv.width, snapCv.height); sctx.drawImage(cv, 0, 0); snapView = { ...v };
      scaleBar(v);
    }
    const zoomAt = (f: number, X: number, Y: number, quick = false) => {
      if (!view) return;
      const wx = view.x + (X - W / 2) / view.k, wy = view.y + (Y - H / 2) / view.k;
      view.k = Math.min(K_MAX, Math.max(K_MIN, view.k * f)); view.x = wx - (X - W / 2) / view.k; view.y = wy - (Y - H / 2) / view.k;
      schedule(quick);
    };
    const where = (e: MouseEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const spotAt = (X: number, Y: number) => (view && live.current.spot ? live.current.spot(latOf(view.y + (Y - H / 2) / view.k), lngOf(view.x + (X - W / 2) / view.k), metresPerPixel(view)) : null);
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { /* the drag still works while the pointer stays over the map */ } drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.classList.add('drag'); setTip(null); }, on);
    cv.addEventListener('pointermove', e => {
      if (drag && view) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; view.x -= dx / view.k; view.y -= dy / view.k;
        return schedule(true);
      }
      const s = spotAt(...where(e));
      setTip(s ? { cx: e.clientX, cy: e.clientY, spot: s } : null);
    }, on);
    cv.addEventListener('pointerup', e => { const was = drag; drag = null; cv.classList.remove('drag'); if (was && was.moved < 4) spotAt(...where(e))?.pick?.(); }, on);
    cv.addEventListener('pointercancel', () => { drag = null; cv.classList.remove('drag'); }, on);
    cv.addEventListener('pointerleave', () => setTip(null), on);
    // a plain scroll moves the page; the map zooms on a pinch, or a scroll with ⌘ or Ctrl held
    cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.01), ...where(e), true); }, { passive: false, signal: off.signal });
    cv.addEventListener('dblclick', e => zoomAt(2, ...where(e)), on);
    cv.addEventListener('keydown', e => {
      if (!view) return;
      const step = 60 / view.k;
      if (e.key === '+' || e.key === '=') return zoomAt(1.5, W / 2, H / 2, true);
      if (e.key === '-') return zoomAt(1 / 1.5, W / 2, H / 2, true);
      if (e.key === 'ArrowUp') view.y -= step; else if (e.key === 'ArrowDown') view.y += step; else if (e.key === 'ArrowLeft') view.x -= step; else if (e.key === 'ArrowRight') view.x += step; else return;
      e.preventDefault(); schedule(true);
    }, on);
    const sized = new ResizeObserver(() => {
      const w = cv.clientWidth;
      if (!w || w === W) return;
      W = w;
      const dpr = devicePixelRatio || 1;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (fitTo) { view = fitBox(fitTo, W, H); fitTo = null; }
      schedule();
    });
    sized.observe(cv);
    // the colours come from the theme, so a change of theme is a reason to draw again
    const themed = new MutationObserver(() => schedule());
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const scheme = matchMedia('(prefers-color-scheme: dark)'), onScheme = () => schedule();
    scheme.addEventListener('change', onScheme);
    ctl.current = {
      schedule: () => schedule(),
      fit: box => { if (W) { view = fitBox(box, W, H); schedule(); } else fitTo = box; },
      zoom: f => zoomAt(f, W / 2, H / 2),
    };
    return () => { off.abort(); sized.disconnect(); themed.disconnect(); scheme.removeEventListener('change', onScheme); cancelAnimationFrame(raf); clearTimeout(idle); tiles.clear(); ctl.current = null; };
  }, [height]);

  useEffect(() => { ctl.current?.schedule(); }, [p.lines, p.points, p.marks, p.streets]);
  const fitKey = p.fit.join(','), fitted = useRef<string | null>(fitKey);
  useEffect(() => { if (fitted.current !== fitKey) { fitted.current = fitKey; ctl.current?.fit(p.fit); } }, [fitKey]);

  return (
    <div className="map">
      <div className="map-frame" style={{ height }}>
        <div ref={tilesRef} className="map-tiles quiet" />
        <canvas ref={cvRef} tabIndex={0} role="img" aria-label={p.label} style={{ height }} />
        <div className="map-zoom"><button onClick={() => ctl.current?.zoom(1.6)} aria-label="Zoom in">+</button><button onClick={() => ctl.current?.zoom(1 / 1.6)} aria-label="Zoom out">−</button></div>
        <div className="map-scale"><i ref={barRef} /><span ref={barTextRef} /></div>
        {p.streets && <MapCredit />}
      </div>
      <p className="map-hint">Drag to move. Pinch, or hold ⌘ or Ctrl and scroll, to zoom. Double-click zooms in.</p>
      {tip && (
        <div className="tip" style={{ left: Math.min(tip.cx + 14, innerWidth - 300), top: Math.max(8, tip.cy - 24 - tip.spot.rows.length * 22) }}>
          <div className="t-date">{tip.spot.title}</div>
          {tip.spot.rows.map((r, i) => <div key={i} className="map-tiprow">{r.value && <b>{r.value}</b>}<span>{r.label}</span></div>)}
        </div>
      )}
    </div>
  );
}
