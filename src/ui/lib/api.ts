import { useEffect, useRef, useState } from 'react';

const cache = new Map<string, Promise<unknown>>();
/** Asks the local API once per address and keeps the answer for the life of the page. */
export function get<T>(url: string): Promise<T> {
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }).catch(e => { cache.delete(url); throw e; }));
  return cache.get(url) as Promise<T>;
}

/** Fetches and keeps the previous value while a new one loads, so charts hold their frame instead of flashing. */
export function useApi<T>(url: string | null): { data: T | undefined; loading: boolean; error?: string } {
  const [state, setState] = useState<{ data?: T; loading: boolean; error?: string }>({ loading: !!url });
  const current = useRef(url);
  useEffect(() => {
    current.current = url;
    if (!url) return;
    setState(s => ({ ...s, loading: true }));
    get<T>(url).then(d => { if (current.current === url) setState({ data: d, loading: false }); })
      .catch(e => { if (current.current === url) setState(s => ({ ...s, loading: false, error: String(e) })); });
  }, [url]);
  return { data: state.data, loading: state.loading, error: state.error };
}
