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
