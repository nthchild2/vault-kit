// A plain local HTTP server over a vault. It listens on 127.0.0.1 only and answers GET only; routes are registered by the app.
// A route answers with JSON, or with a file or bytes when it says so. Folders of files can be served under a prefix, guarded: only the named
// kinds of file, and only from inside the folder. The server asks nothing of the outside world.
import { createServer, type Server } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import type { Vault } from './vault.ts';

/** Answers one route. What it returns is sent as JSON, unless it is a `Reply`. It may return a promise. */
export type Handler = (v: Vault, q: URLSearchParams) => unknown;

/** An answer that is not JSON: a file from disk, bytes, or nothing found. */
export class Reply {
  readonly status: number; readonly type?: string; readonly maxAge?: number; readonly file?: string; readonly bytes?: Uint8Array;
  constructor(r: { status: number; type?: string; maxAge?: number; file?: string; bytes?: Uint8Array }) { this.status = r.status; this.type = r.type; this.maxAge = r.maxAge; this.file = r.file; this.bytes = r.bytes; }
}
/** Answers with a file from disk. The route decides which file; never build the path from the request without checking it. */
export const sendFile = (file: string, type: string, maxAge = 86400) => new Reply({ status: 200, type, maxAge, file });
export const sendBytes = (bytes: Uint8Array, type: string, maxAge = 86400) => new Reply({ status: 200, type, maxAge, bytes });
export const notFound = () => new Reply({ status: 404 });

/** A folder served under a URL prefix. `root` is asked on each request, so a rebuilt vault that moved the folder is followed without a restart;
 *  null means there is no folder. `types` maps the file endings that may be served to their content types; anything else is refused. */
export interface Folder { prefix: string; root: (v: Vault) => string | null; types: Record<string, string>; maxAge?: number }

export interface ServeOptions { name: string; vault: Vault; port: number; routes: Record<string, Handler>; folders?: Folder[] }

export function serve({ name, vault, port, routes, folders = [] }: ServeOptions): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    try { vault.refresh(); } catch (e) { console.error('vault refresh failed', e); }
    const folder = req.method === 'GET' ? folders.find(f => url.pathname.startsWith(f.prefix)) : undefined;
    const root = folder?.root(vault);
    if (folder && root) {
      const base = resolve(root), file = resolve(base, decodeURIComponent(url.pathname.slice(folder.prefix.length)));
      const type = folder.types[extname(file).toLowerCase()];
      try {
        if (!type || !(file + sep).startsWith(base + sep) || !statSync(file).isFile()) throw new Error('not allowed');
        res.writeHead(200, { 'content-type': type, 'cache-control': `private, max-age=${folder.maxAge ?? 86400}` });
        createReadStream(file).pipe(res);
      } catch { res.writeHead(404); res.end(); }
      return;
    }
    const h = routes[url.pathname];
    if (req.method !== 'GET' || !h) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{"error":"not found"}'); return; }
    const fail = (e: unknown) => { console.error(e); res.writeHead(500, { 'content-type': 'application/json' }); res.end('{"error":"server error"}'); };
    try {
      Promise.resolve(h(vault, url.searchParams)).then(answer => {
        if (answer instanceof Reply) {
          if (answer.status !== 200 || (!answer.file && !answer.bytes)) { res.writeHead(answer.status === 200 ? 404 : answer.status); res.end(); return; }
          const head: Record<string, string | number> = { 'content-type': answer.type ?? 'application/octet-stream', 'cache-control': `private, max-age=${answer.maxAge ?? 86400}` };
          if (answer.file) { head['content-length'] = statSync(answer.file).size; res.writeHead(200, head); createReadStream(answer.file).pipe(res); }
          else { res.writeHead(200, head); res.end(answer.bytes); }
          return;
        }
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        res.end(JSON.stringify(answer));
      }).catch(fail);
    } catch (e) { fail(e); }
  }).listen(port, '127.0.0.1', () => console.log(`${name} API on http://127.0.0.1:${port} (vault: ${Object.values(vault.paths).join(', ')}, read-only)`));
}
