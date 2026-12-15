import { getDb } from "./db";
import { Store } from "./store";

const globalRef = globalThis as typeof globalThis & { __cairStore?: Store };

/** One store per process; seeds the demo shop on first use. */
export function getStore(): Store {
  if (!globalRef.__cairStore) {
    const store = new Store(getDb());
    store.seed();
    globalRef.__cairStore = store;
  }
  return globalRef.__cairStore;
}

export const DEMO_EMPLOYER_ID = "emp_sari";

/**
 * Reset is a video-take tool, not a visitor-facing button. It is on in
 * development so a local take can start clean, and off in production unless
 * `CAIR_ALLOW_RESET=1` is set deliberately. On a shared judge demo, one
 * visitor must not be able to wipe another visitor's payout.
 */
export function resetAllowed(): boolean {
  if (process.env.CAIR_ALLOW_RESET === "1") return true;
  return process.env.NODE_ENV !== "production";
}
