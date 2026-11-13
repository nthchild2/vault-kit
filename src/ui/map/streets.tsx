// The street map under a map: square map images laid out for a view, and the switch that turns them on.
// The images come from OpenStreetMap, so they are off until a person switches them on, and the page never asks OpenStreetMap itself:
// it asks the app's own server (the route built on the server core's `createTiles`), which fetches each square once and keeps it.
import { useSyncExternalStore } from 'react';
import { TILE, type MapView } from './geo.ts';

/** Where one map square is asked for. */
export type TileUrl = (z: number, x: number, y: number) => string;
/** The app's own server, at the route the kit's examples use. */
export const localTiles: TileUrl = (z, x, y) => `/api/tile?z=${z}&x=${x}&y=${y}`;

/* ── the switch ── */
const chosen = new Map<string, boolean>(), listeners = new Map<string, Set<() => void>>();
const read = (name: string) => { if (!chosen.has(name)) { let on = false; try { on = localStorage.getItem(name) === '1'; } catch { /* private mode */ } chosen.set(name, on); } return chosen.get(name)!; };

/** Whether maps are drawn over streets. Off until a person switches it on; kept in the browser under `name`, and every map on the page that uses the same name follows it. */
export function useStreets(name = 'map.streets'): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    cb => { const set = listeners.get(name) ?? listeners.set(name, new Set()).get(name)!; set.add(cb); return () => { set.delete(cb); }; },
    () => read(name), () => false);
  return [on, v => { chosen.set(name, v); try { localStorage.setItem(name, v ? '1' : '0'); } catch { /* private mode */ } listeners.get(name)?.forEach(f => f()); }];
}

/** The "Street map" switch. Its hint says what is fetched and from where. */
export function StreetsButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <button className="chipbtn" aria-pressed={on} onClick={() => onChange(!on)} title="Draws the map over streets. The map images for this area are fetched from OpenStreetMap the first time and kept on this computer.">Street map</button>;
}

/** The credit OpenStreetMap asks for. It belongs on every map that shows its images. */
export const MapCredit = () => <a className="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>;

/* ── the squares ── */
interface Square { tz: number; tx: number; ty: number; done: boolean; img: HTMLImageElement }

/** Lays the map squares for a view into `host`, an element the size of the map. `place` is called whenever the view changes: with `settle` it chooses the squares
 *  for the view (those already there stay until the new ones have loaded, so the map never blanks); without it the squares already there are only moved, which is quick enough to do on every frame of a drag. */
export function tileLayer(host: HTMLElement, url: TileUrl = localTiles) {
  const have = new Map<string, Square>();
  let turn = 0;
  const clear = () => { if (have.size) { host.replaceChildren(); have.clear(); } };
  function place(view: MapView, w: number, h: number, settle: boolean) {
    const left = view.x * view.k - w / 2, top = view.y * view.k - h / 2;
    if (settle) {
      // on a sharp screen the squares one level finer are drawn smaller, so the streets stay crisp
      const finer = (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) > 1.5 ? 1 : 0;
      const tz = Math.min(19, Math.max(2, Math.round(Math.log2(view.k / TILE)) + finer)), n = 2 ** tz, ts = view.k / n;
      const want = new Set<string>(), mine = ++turn;
      const tidy = () => { if (mine !== turn || ![...want].every(k => have.get(k)?.done)) return; for (const [k, q] of have) if (!want.has(k)) { q.img.remove(); have.delete(k); } };
      for (let ty = Math.floor(top / ts); ty <= Math.floor((top + h) / ts); ty++) {
        if (ty < 0 || ty >= n) continue;
        for (let tx = Math.floor(left / ts); tx <= Math.floor((left + w) / ts); tx++) {
          const key = `${tz}/${tx}/${ty}`;
          want.add(key);
          if (have.has(key)) continue;
          const img = document.createElement('img');
          img.alt = ''; img.draggable = false;
          const q: Square = { tz, tx, ty, done: false, img };
          img.onload = () => { q.done = true; tidy(); };
          img.onerror = () => { q.done = true; img.style.visibility = 'hidden'; tidy(); };
          img.src = url(tz, ((tx % n) + n) % n, ty);
          have.set(key, q); host.append(img);
        }
      }
      tidy();
    }
    for (const q of have.values()) {
      const ts = view.k / 2 ** q.tz, l = Math.round(q.tx * ts - left), t = Math.round(q.ty * ts - top);
      const s = q.img.style;
      s.left = `${l}px`; s.top = `${t}px`; s.width = `${Math.round((q.tx + 1) * ts - left) - l}px`; s.height = `${Math.round((q.ty + 1) * ts - top) - t}px`;
    }
  }
  return { place, clear };
}
