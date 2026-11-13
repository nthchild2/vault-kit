// Street-map images for drawing a route on a map. This is the one place a server built on the kit asks anything of the outside world,
// and it only happens when a person switches the street map on: the image of each map square is fetched from OpenStreetMap
// once, kept in the app's cache, and served from there ever after. What OpenStreetMap learns is which squares were asked for.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SOURCE = 'https://tile.openstreetmap.org';

/** `dir` is the folder the squares are kept in; `userAgent` names the app to OpenStreetMap, as its usage policy asks. */
export function createTiles({ dir, userAgent }: { dir: string; userAgent: string }) {
  // OpenStreetMap asks for no more than two requests at a time from one program
  let busy = 0;
  const waiting: (() => void)[] = [];
  async function turn<T>(job: () => Promise<T>): Promise<T> {
    if (busy >= 2) await new Promise<void>(go => waiting.push(go));
    busy++;
    try { return await job(); } finally { busy--; waiting.shift()?.(); }
  }
  const fetching = new Map<string, Promise<Buffer | null>>();

  /** One square of the map as a PNG, from the cache or, the first time, from OpenStreetMap. */
  function tile(z: number, x: number, y: number): Promise<Buffer | null> {
    const n = 2 ** z;
    if (![z, x, y].every(Number.isInteger) || z < 0 || z > 19 || x < 0 || x >= n || y < 0 || y >= n) return Promise.resolve(null);
    const key = `${z}/${x}/${y}`, file = join(dir, String(z), String(x), `${y}.png`);
    const going = fetching.get(key);
    if (going) return going;
    const job = (async () => {
      try { return await readFile(file); } catch { /* not kept yet */ }
      return turn(async () => {
        const r = await fetch(`${SOURCE}/${key}.png`, { headers: { 'user-agent': userAgent } });
        if (!r.ok) return null;
        const png = Buffer.from(await r.arrayBuffer());
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, png);
        return png;
      });
    })().catch(() => null).finally(() => fetching.delete(key));
    fetching.set(key, job);
    return job;
  }
  return { tile };
}
