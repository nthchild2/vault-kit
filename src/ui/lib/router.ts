import { useEffect, useState } from 'react';

/** Hash routes like "#/compare?m=a,b&from=2025-01-01". State lives in the URL so views can be bookmarked. */
export interface Route { path: string; q: URLSearchParams }
const parse = (home: string): Route => {
  const h = location.hash.replace(/^#/, '') || home;
  const [path, qs] = h.split('?');
  return { path: path || home, q: new URLSearchParams(qs ?? '') };
};
/** The route in the address bar. `home` is the screen an empty address stands for. */
export function useRoute(home = '/'): Route {
  const [r, setR] = useState(() => parse(home));
  useEffect(() => { const on = () => setR(parse(home)); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, [home]);
  return r;
}
export function go(path: string, q?: Record<string, string | undefined>, replace = false) {
  const qs = q ? new URLSearchParams(Object.entries(q).filter(([, v]) => v != null && v !== '') as [string, string][]).toString() : '';
  const h = '#' + path + (qs ? '?' + qs : '');
  if (replace) history.replaceState(null, '', h); else location.hash = h;
  if (replace) dispatchEvent(new HashChangeEvent('hashchange'));
}
export const href = (path: string, q?: Record<string, string>) => '#' + path + (q ? '?' + new URLSearchParams(q).toString() : '');
