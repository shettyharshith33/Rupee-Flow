// Lightweight client-side cache (memory + localStorage) to avoid redundant API/MongoDB requests.
// Automatically invalidated on any write (add/edit/delete transaction, category, ledger, recurring)
// or when the user taps the manual Refresh button.

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const PREFIX = "rf27_cache:";
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes
const memoryCache = new Map<string, CacheEntry<unknown>>();

export function getCached<T>(key: string, ttlMs = DEFAULT_TTL_MS): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (mem && now - mem.timestamp < ttlMs) {
    return mem.data;
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      if (raw) {
        const parsed = JSON.parse(raw) as CacheEntry<T>;
        if (parsed && now - parsed.timestamp < ttlMs) {
          memoryCache.set(key, parsed);
          return parsed.data;
        }
      }
    } catch {
      // Ignore storage quota/parse issues
    }
  }

  return null;
}

export function setCached<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, timestamp: Date.now() };
  memoryCache.set(key, entry);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(entry));
    } catch {
      // Ignore storage quota issues
    }
  }
}

export function invalidateAllCache(): void {
  memoryCache.clear();
  if (typeof window !== "undefined") {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(PREFIX)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  }
}

export const REFRESH_EVENT = "rupeeflow:refresh";

export function triggerAppRefresh(): void {
  invalidateAllCache();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(REFRESH_EVENT));
  }
}
