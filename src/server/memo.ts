// Results that take a full pass over the vault are kept until the vault is reopened (a rebuild replaces vault.epoch).
import type { Vault } from './vault.ts';

const store = new WeakMap<object, Map<string, unknown>>();
export function cached<T>(v: Vault, key: string, make: () => T): T {
  let m = store.get(v.epoch);
  if (!m) store.set(v.epoch, (m = new Map()));
  if (!m.has(key)) m.set(key, make());
  return m.get(key) as T;
}
