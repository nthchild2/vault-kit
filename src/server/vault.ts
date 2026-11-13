// Opens a vault read-only: one database or several named ones, and the app's own cache beside them (never inside the vault).
// If a vault file changes while the server runs (its pipeline rebuilt it), the next request reopens it and rebuilds the cache.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** How an app builds its cache from the vault. `stamp` changes whenever a vault file does; `isCurrent` says whether the cache was built from that stamp. */
export interface CacheBuilder {
  isCurrent: (cache: DatabaseSync, stamp: string) => boolean;
  build: (db: DatabaseSync, cache: DatabaseSync, stamp: string, dbs: Record<string, DatabaseSync>) => void;
}
export interface VaultOptions {
  /** The folder for the app's cache. It is created if missing and must be outside the vault. */
  cacheDir: string;
  /** Builds the app's cache. Without one the cache database is still there for the app and the kit to keep things in. */
  cache?: CacheBuilder;
}
/** An open vault. `db` and `path` are the first database, which is all a vault with one database needs; `dbs` and `paths` hold every database by name. */
export interface Vault {
  path: string; db: DatabaseSync;
  paths: Record<string, string>; dbs: Record<string, DatabaseSync>;
  cache: DatabaseSync;
  /** Changes whenever any database of the vault is reopened. */
  stamp: string;
  /** A new object each time the vault is reopened, for keeping results that are good until then (see memo.ts). */
  epoch: object;
  /** Whether a table or view exists, in the first database or the one named. */
  has: (table: string, db?: string) => boolean;
  /** Reopens any database whose file changed. The server calls it before every answer. */
  refresh: () => void;
}

const stampOf = (path: string) => { const st = statSync(path); return { stamp: `${st.size}:${st.mtimeMs}`, age: Date.now() - st.mtimeMs }; };

/** Opens one database (a path) or several (`{ name: path }`; the first is the main one). Every database is opened read-only. */
export function openVault(databases: string | Record<string, string>, options: VaultOptions): Vault {
  const paths: Record<string, string> = {};
  for (const [name, p] of Object.entries(typeof databases === 'string' ? { main: databases } : databases)) {
    paths[name] = resolve(p);
    if (!existsSync(paths[name])) throw new Error(`Vault database not found: ${paths[name]}`);
  }
  const names = Object.keys(paths), main = names[0];
  if (!main) throw new Error('A vault needs at least one database.');
  mkdirSync(options.cacheDir, { recursive: true });
  // one cache per vault, named after where the vault is
  const id = names.length === 1 ? paths[main] : names.map(n => `${n}=${paths[n]}`).join('\n');
  const cache = new DatabaseSync(join(options.cacheDir, createHash('sha256').update(id).digest('hex').slice(0, 16) + '.sqlite'));
  cache.exec('PRAGMA journal_mode=WAL');
  const tables: Record<string, Set<string>> = {};
  const current: Record<string, string> = {};
  const v: Vault = {
    path: paths[main], paths, cache, db: null as unknown as DatabaseSync, dbs: {}, stamp: '', epoch: {},
    has: (t, db = main) => tables[db]?.has(t) ?? false,
    refresh() {
      const reopened: Record<string, string> = {};
      for (const name of names) {
        const { stamp, age } = stampOf(paths[name]);
        // wait until the file has been still for a few seconds, so a rebuild in progress is never read half-written
        if (stamp === current[name] || (current[name] && age < 4000)) continue;
        const next = new DatabaseSync(paths[name], { readOnly: true });
        // a pipeline may mark a database while it rebuilds it (_about.build_state = 'building'); keep serving the previous state until it's done
        try { if ((next.prepare("SELECT value FROM _about WHERE key='build_state'").get() as { value?: string } | undefined)?.value === 'building') { next.close(); continue; } } catch { /* no marker in this database */ }
        try { v.dbs[name]?.close(); } catch { /* already closed */ }
        v.dbs[name] = next;
        reopened[name] = stamp;
      }
      if (!Object.keys(reopened).length) return;
      v.db = v.dbs[main];
      v.epoch = {};
      const stamp = names.map(n => reopened[n] ?? current[n] ?? '').join('|');
      if (options.cache && v.db && !options.cache.isCurrent(cache, stamp)) options.cache.build(v.db, cache, stamp, v.dbs);
      for (const name of Object.keys(reopened)) tables[name] = new Set((v.dbs[name].prepare("SELECT name FROM sqlite_master WHERE type IN ('table','view')").all() as { name: string }[]).map(r => r.name));
      Object.assign(current, reopened);
      v.stamp = stamp;
    },
  };
  v.refresh();
  return v;
}
