// The arithmetic every map shares: the map's own way of flattening the globe, a view of it, and lengths on the ground.

/** How far it is around the world at the equator, in metres. */
export const WORLD_M = 40075016.686;
/** The side of one street-map square, in pixels. */
export const TILE = 256;

/** A box on the globe: south, west, north, east, in degrees. */
export type GeoBox = [south: number, west: number, north: number, east: number];
/** A view of the map: its centre in world terms (0 to 1, west to east and north to south) and `k`, how many pixels wide the whole world would be. */
export interface MapView { x: number; y: number; k: number }

// Web Mercator: 0 to 1 across the world, west to east and north to south
export const mercX = (lng: number) => (lng + 180) / 360;
export const mercY = (lat: number) => { const s = Math.sin((lat * Math.PI) / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
export const latOf = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
export const lngOf = (x: number) => x * 360 - 180;

/** Metres across one pixel at the middle of a view. */
export const metresPerPixel = (view: MapView) => (WORLD_M * Math.cos((latOf(view.y) * Math.PI) / 180)) / view.k;

export const K_MIN = TILE * 4, K_MAX = TILE * 2 ** 19.5;

/** The view that holds a box inside a picture of `w` by `h` pixels, with `pad` pixels to spare on each side. It never shows less than `leastM` metres across. */
export function fitBox(box: GeoBox, w: number, h: number, { pad = 30, leastM = 400, kMax = K_MAX }: { pad?: number; leastM?: number; kMax?: number } = {}): MapView {
  const x0 = mercX(box[1]), x1 = mercX(box[3]), y0 = mercY(box[2]), y1 = mercY(box[0]);
  const least = leastM / (WORLD_M * Math.cos((((box[0] + box[2]) / 2) * Math.PI) / 180));
  const k = Math.min((w - 2 * pad) / Math.max(least, x1 - x0), (h - 2 * pad) / Math.max(least, y1 - y0));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: Math.min(kMax, Math.max(K_MIN, k)) };
}

/** The box around a set of points given as [latitude, longitude]. */
export function boxOf(points: ArrayLike<readonly [number, number]>): GeoBox | null {
  if (!points.length) return null;
  let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
  for (let i = 0; i < points.length; i++) { const [lat, lng] = points[i]; if (lat < s) s = lat; if (lat > n) n = lat; if (lng < w) w = lng; if (lng > e) e = lng; }
  return [s, w, n, e];
}

const LENGTHS = [10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6];
/** The longest round length, in metres, that is no longer than `maxM`: what a scale bar shows. */
export function niceLength(maxM: number): number { let best = LENGTHS[0]; for (const v of LENGTHS) if (v <= maxM) best = v; return best; }
export const lengthText = (m: number) => (m >= 1000 ? `${(m / 1000).toLocaleString('en-US')} km` : `${m} m`);
