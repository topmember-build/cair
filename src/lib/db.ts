import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export type Db = DatabaseSync;

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS employers (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  city         TEXT NOT NULL,
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS workers (
  id               TEXT PRIMARY KEY,
  employer_id      TEXT NOT NULL,
  name             TEXT NOT NULL,
  role             TEXT NOT NULL,
  rate_per_hour_sen INTEGER NOT NULL,
  pubkey           TEXT,
  created_at       INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS shifts (
  id          TEXT PRIMARY KEY,
  worker_id   TEXT NOT NULL,
  started_at  INTEGER NOT NULL,
  ended_at    INTEGER
);

CREATE TABLE IF NOT EXISTS ledger (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ts         INTEGER NOT NULL,
  debit      TEXT NOT NULL,
  credit     TEXT NOT NULL,
  amount_sen INTEGER NOT NULL,
  ref_type   TEXT NOT NULL,
  ref_id     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payouts (
  id          TEXT PRIMARY KEY,
  idem_key    TEXT NOT NULL UNIQUE,
  worker_id   TEXT NOT NULL,
  employer_id TEXT NOT NULL,
  amount_sen  INTEGER NOT NULL,
  kind        TEXT NOT NULL,
  status      TEXT NOT NULL,
  tx_ref      TEXT,
  latency_ms  INTEGER,
  error       TEXT,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS topups (
  id          TEXT PRIMARY KEY,
  employer_id TEXT NOT NULL,
  amount_sen  INTEGER NOT NULL,
  status      TEXT NOT NULL,
  tx_ref      TEXT,
  latency_ms  INTEGER,
  rail        TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_workers_employer ON workers(employer_id);
CREATE INDEX IF NOT EXISTS idx_shifts_worker ON shifts(worker_id, started_at);
CREATE INDEX IF NOT EXISTS idx_payouts_worker ON payouts(worker_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ledger_accounts ON ledger(debit, credit);
`;

export function openDb(path: string): Db {
  if (path !== ":memory:" && !path.startsWith("file:")) {
    mkdirSync(dirname(resolve(path)), { recursive: true });
  }
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 5000");
  if (path !== ":memory:") db.exec("PRAGMA journal_mode = WAL");
  db.exec(SCHEMA);
  return db;
}

const globalRef = globalThis as typeof globalThis & { __cairDb?: Db };

/**
 * Where the demo keeps its books.
 *
 * A file is the right answer on a machine that owns a disk. On a read-only or
 * throwaway filesystem (a serverless function, a container with no volume) we
 * fall back to the temporary directory and then to memory, and say so once — a
 * demo that dies on boot is worse than a demo that forgets yesterday.
 */
function resolveDbPath(): { path: string; note: string } {
  const configured = process.env.CAIR_DB;
  if (configured === "memory") return { path: ":memory:", note: "in memory" };

  const candidates = configured
    ? [configured]
    : [".data/cair.db", join(tmpdir(), "cair.db"), ":memory:"];

  for (const candidate of candidates) {
    try {
      if (candidate !== ":memory:" && !candidate.startsWith("file:")) {
        mkdirSync(dirname(resolve(candidate)), { recursive: true });
      }
      return { path: candidate, note: candidate };
    } catch {
      // Try the next one.
    }
  }
  return { path: ":memory:", note: "in memory (no writable disk)" };
}

export function getDb(): Db {
  if (!globalRef.__cairDb) {
    const chosen = resolveDbPath();
    try {
      globalRef.__cairDb = openDb(chosen.path);
    } catch (error) {
      console.warn(`[cair] could not open ${chosen.path}:`, (error as Error).message);
      globalRef.__cairDb = openDb(":memory:");
    }
  }
  return globalRef.__cairDb;
}
