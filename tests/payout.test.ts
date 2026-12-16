import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { openDb } from "../src/lib/db";
import { statusForCode } from "../src/lib/errors";
import { RailUnknownError } from "../src/lib/rail";
import type { PaymentOutcome, PaymentRail, PayoutResult } from "../src/lib/rail";
import { Store } from "../src/lib/store";

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;

/** A rail whose answers the test controls. `unknown` makes payout time out. */
class TestRail implements PaymentRail {
  readonly kind = "simulated" as const;
  payoutCalls = 0;
  depositCalls = 0;
  outcome: PaymentOutcome = "paid";

  constructor(private readonly unknown = false) {}

  async payout(): Promise<PayoutResult> {
    this.payoutCalls += 1;
    if (this.unknown) throw new RailUnknownError("send_payment did not answer", "0xdeadbeef");
    return { txRef: "0xok", latencyMs: 12 };
  }

  async deposit(): Promise<PayoutResult> {
    this.depositCalls += 1;
    return { txRef: "0xtopup", latencyMs: 10 };
  }

  async status() {
    return { kind: this.kind, reachable: true, nodeId: "test", channelCount: 1, note: "test" };
  }

  async lookupPayment(): Promise<PaymentOutcome> {
    return this.outcome;
  }
}

function freshDb(): Store {
  const store = new Store(openDb(":memory:"));
  store.seed(T0);
  store.db.exec("DELETE FROM shifts;");
  return store;
}

describe("payout: reservation across database connections", () => {
  it("lets only one of two connections reserve the same wages", async () => {
    const dir = mkdtempSync(join(tmpdir(), "cair-race-"));
    const path = join(dir, "books.db");
    const dbA = openDb(path);
    const a = new Store(dbA);
    a.seed(T0);
    a.db.exec("DELETE FROM shifts");
    const dbB = openDb(path);
    const b = new Store(dbB);

    try {
      a.startShift("w_dwi", T0);
      a.stopShift("w_dwi", T0 + HOUR); // Rp 23.000/h -> 2.300.000 sen earned

      let release!: (result: PayoutResult) => void;
      const gate = new Promise<PayoutResult>((resolve) => {
        release = resolve;
      });
      let reached!: () => void;
      const atRail = new Promise<void>((resolve) => {
        reached = resolve;
      });
      const blocked: PaymentRail = {
        kind: "simulated",
        async payout() {
          reached();
          return gate;
        },
        async deposit() {
          return { txRef: "0x", latencyMs: 1 };
        },
        async status() {
          return { kind: "simulated", reachable: true, nodeId: null, channelCount: 1, note: "test" };
        },
      };

      // A reserves 1.500.000 sen and commits before its rail call blocks.
      const first = a.requestPayout("w_dwi", 1_500_000, "race-first", blocked, T0 + HOUR);
      await atRail;

      // B shares the same file but opens its own connection. Before checks and
      // reservation shared one write transaction, this also succeeded and paid
      // 3.000.000 sen against 2.300.000 sen earned.
      await expect(
        b.requestPayout("w_dwi", 1_500_000, "race-second", new TestRail(), T0 + HOUR),
      ).rejects.toMatchObject({ code: "over_earned" });

      release({ txRef: "0xfirst", latencyMs: 5 });
      expect((await first).status).toBe("paid");
      expect(a.workerState("w_dwi", T0 + HOUR).paidSen).toBe(1_500_000);
      expect(a.health(T0 + HOUR).ok).toBe(true);
    } finally {
      dbA.close();
      dbB.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("health: invariants", () => {
  it("fails when a worker has been paid more than they earned", async () => {
    const store = freshDb();
    store.startShift("w_rina", T0);
    store.stopShift("w_rina", T0 + HOUR); // 2.400.000 sen
    const payout = await store.requestPayout(
      "w_rina",
      2_400_000,
      "k-full",
      new TestRail(),
      T0 + HOUR,
    );
    expect(store.health(T0 + HOUR).ok).toBe(true);

    // Simulate an overpayment that the old health check could not see.
    store.db
      .prepare("UPDATE payouts SET amount_sen = amount_sen + 1 WHERE id = ?")
      .run(payout.id);
    const health = store.health(T0 + HOUR);
    expect(health.ok).toBe(false);
    const check = health.checks.find((c) => c.name === "no worker paid more than earned");
    expect(check?.ok).toBe(false);
    expect(check?.detail).toContain("Rina");
    expect(statusForCode("rail_unknown")).toBe(502);
  });

  it("counts settled payouts and volume for the public stats", async () => {
    const store = freshDb();
    store.startShift("w_rina", T0);
    await store.requestPayout("w_rina", 500_000, "k-stat", new TestRail(), T0 + HOUR);
    expect(store.stats()).toEqual({
      paidPayouts: 1,
      paidVolumeSen: 500_000,
      lastPayoutAt: T0 + HOUR,
    });
  });
});

describe("payout: unknown outcome", () => {
  it("keeps the reservation and the hash instead of guessing failure", async () => {
    const store = freshDb();
    store.startShift("w_rina", T0);
    await expect(
      store.requestPayout("w_rina", 500_000, "k-unknown", new TestRail(true), T0 + HOUR),
    ).rejects.toMatchObject({ code: "rail_unknown" });

    const state = store.workerState("w_rina", T0 + HOUR);
    expect(state.paidSen).toBe(0);
    expect(state.inFlightSen).toBe(500_000);
    expect(state.history[0].status).toBe("paying");
    expect(state.history[0].txRef).toBe("0xdeadbeef");
    expect(state.history[0].error).toMatch(/^rail_unknown/);
    expect(store.floatBalance("emp_sari")).toBe(150_000_000 - 500_000);

    const health = store.health(T0 + HOUR);
    expect(health.ok).toBe(false);
    const stuck = health.checks.find((c) => c.name === "no payment stuck in flight");
    expect(stuck?.detail).toContain("awaiting reconciliation");

    // The node says the payment landed: settle it without moving money twice.
    const reconcile = new TestRail();
    reconcile.outcome = "paid";
    const resolved = await store.reconcilePayout(state.history[0].id, reconcile, T0 + HOUR);
    expect(resolved.status).toBe("paid");
    expect(store.workerState("w_rina", T0 + HOUR).paidSen).toBe(500_000);
    expect(store.floatBalance("emp_sari")).toBe(150_000_000 - 500_000);
    expect(store.health(T0 + HOUR).ok).toBe(true);
  });

  it("reverses exactly once when the node later reports failure", async () => {
    const store = freshDb();
    store.startShift("w_rina", T0);
    await expect(
      store.requestPayout("w_rina", 500_000, "k-unknown-2", new TestRail(true), T0 + HOUR),
    ).rejects.toMatchObject({ code: "rail_unknown" });
    const payout = store.workerState("w_rina", T0 + HOUR).history[0];

    const reconcile = new TestRail();
    reconcile.outcome = "failed";
    const resolved = await store.reconcilePayout(payout.id, reconcile, T0 + HOUR);
    expect(resolved.status).toBe("failed");
    // A second reconcile is a no-op: the reversal is posted exactly once.
    const again = await store.reconcilePayout(payout.id, reconcile, T0 + HOUR);
    expect(again.status).toBe("failed");
    expect(store.floatBalance("emp_sari")).toBe(150_000_000);
    expect(store.workerState("w_rina", T0 + HOUR).availableSen).toBe(2_400_000);
    expect(store.health(T0 + HOUR).ok).toBe(true);
  });

  it("leaves a still-pending payment in flight", async () => {
    const store = freshDb();
    store.startShift("w_rina", T0);
    await expect(
      store.requestPayout("w_rina", 500_000, "k-unknown-3", new TestRail(true), T0 + HOUR),
    ).rejects.toMatchObject({ code: "rail_unknown" });
    const payout = store.workerState("w_rina", T0 + HOUR).history[0];

    const reconcile = new TestRail();
    reconcile.outcome = "pending";
    const still = await store.reconcilePayout(payout.id, reconcile, T0 + HOUR);
    expect(still.status).toBe("paying");
    expect(store.health(T0 + HOUR).ok).toBe(false);
  });
});

describe("top-up idempotency", () => {
  it("credits a keyed top-up once and refuses a different amount under the same key", async () => {
    const store = freshDb();
    const rail = new TestRail();
    const first = await store.topUp("emp_sari", 100_000, rail, T0, "topup-key-1");
    const replay = await store.topUp("emp_sari", 100_000, rail, T0 + 1000, "topup-key-1");
    expect(replay.topup.id).toBe(first.topup.id);
    expect(rail.depositCalls).toBe(1);
    expect(store.floatBalance("emp_sari")).toBe(150_000_000 + 100_000);

    await expect(
      store.topUp("emp_sari", 200_000, rail, T0, "topup-key-1"),
    ).rejects.toMatchObject({ code: "idempotency_conflict" });
    expect(store.health(T0).ok).toBe(true);
  });
});
