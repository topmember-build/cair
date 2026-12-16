import { describe, expect, it } from "vitest";
import { assertSen, formatIDR, parseRupiahInput, rupiahToSen } from "../src/lib/money";
import { accruedSen } from "../src/lib/accrual";
import { openDb } from "../src/lib/db";
import { keyForWithdrawal } from "../src/lib/idempotency";
import { DomainError, startOfWibDay, Store } from "../src/lib/store";
import { STATUS_BY_CODE, statusForCode } from "../src/lib/errors";
import { asJsonObject } from "../src/lib/body";
import type { PaymentRail, PayoutResult } from "../src/lib/rail";
import { FnnRail, SimulatedRail } from "../src/lib/rail";

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;

class FakeRail implements PaymentRail {
  readonly kind = "simulated" as const;
  calls = 0;
  constructor(private readonly fail = false) {}
  async payout(): Promise<PayoutResult> {
    this.calls += 1;
    if (this.fail) throw new Error("no route");
    return { txRef: "0xfake", latencyMs: 120 };
  }
  async deposit(): Promise<PayoutResult> {
    this.calls += 1;
    return { txRef: "0xfake", latencyMs: 90 };
  }
  async status() {
    return { kind: this.kind, reachable: true, nodeId: "fake", channelCount: 1, note: "test" };
  }
}

function fresh() {
  const db = openDb(":memory:");
  const store = new Store(db);
  store.seed(T0);
  // Most tests want a clean slate; the seeded live shift has its own test.
  store.db.exec("DELETE FROM shifts;");
  return store;
}

describe("money", () => {
  it("formats rupiah without a locale dependency", () => {
    expect(formatIDR(0)).toBe("Rp 0");
    expect(formatIDR(rupiahToSen(1500))).toBe("Rp 1.500");
    expect(formatIDR(rupiahToSen(1_500_000))).toBe("Rp 1.500.000");
    expect(formatIDR(-250_000)).toBe("-Rp 2.500");
  });

  it("refuses non-integer sen", () => {
    expect(() => assertSen(1.5)).toThrow();
    expect(() => assertSen(Number.NaN)).toThrow();
    expect(assertSen(250)).toBe(250);
  });

  it("parses a typed rupiah amount into integer sen", () => {
    expect(parseRupiahInput("7500")).toBe(750_000);
    expect(parseRupiahInput("7.500")).toBe(750_000);
    expect(parseRupiahInput("Rp 12.345")).toBe(1_234_500);
    expect(parseRupiahInput("")).toBeNull();
    expect(parseRupiahInput("0")).toBeNull();
    expect(parseRupiahInput("abc")).toBeNull();
    expect(parseRupiahInput("9999999999999")).toBeNull();
  });
});

describe("accrual", () => {
  it("is zero before the shift starts", () => {
    expect(accruedSen(2_400_000, { startedAt: T0, endedAt: null }, T0 - 1000)).toBe(0);
  });

  it("grows with elapsed time", () => {
    const shift = { startedAt: T0, endedAt: null };
    expect(accruedSen(2_400_000, shift, T0 + HOUR)).toBe(2_400_000); // Rp 24.000
    expect(accruedSen(2_400_000, shift, T0 + HOUR / 2)).toBe(1_200_000); // Rp 12.000
  });

  it("stops at the end of the shift", () => {
    const shift = { startedAt: T0, endedAt: T0 + HOUR };
    expect(accruedSen(2_400_000, shift, T0 + 10 * HOUR)).toBe(2_400_000);
  });

  it("does not truncate a short shift to zero", () => {
    // 30 seconds at Rp 24.000/h is Rp 200. It must survive as a real number.
    expect(accruedSen(2_400_000, { startedAt: T0, endedAt: null }, T0 + 30_000)).toBe(20_000);
  });

  it("stops earning at the maximum shift length", () => {
    const shift = { startedAt: T0, endedAt: null };
    const twelveHours = 12 * HOUR;
    expect(accruedSen(2_400_000, shift, T0 + twelveHours)).toBe(28_800_000);
    expect(accruedSen(2_400_000, shift, T0 + 3 * twelveHours)).toBe(28_800_000);
  });
});

describe("store: paying a worker", () => {
  it("pays only what has been earned", async () => {
    const store = fresh();
    const rail = new FakeRail();
    store.startShift("w_rina", T0);

    const state = store.workerState("w_rina", T0 + HOUR);
    expect(state.accruedSen).toBe(2_400_000);

    const payout = await store.requestPayout("w_rina", 1_000_000, "k1", rail, T0 + HOUR);
    expect(payout.status).toBe("paid");
    expect(store.workerState("w_rina", T0 + HOUR).availableSen).toBe(1_400_000);
    expect(store.floatBalance("emp_sari")).toBe(150_000_000 - 1_000_000);
  });

  it("refuses more than is available", async () => {
    const store = fresh();
    store.startShift("w_rina", T0);
    await expect(
      store.requestPayout("w_rina", 2_400_001, "k1", new FakeRail(), T0 + HOUR),
    ).rejects.toMatchObject({ code: "over_earned" });
  });

  it("refuses a payout the float cannot cover", async () => {
    const store = fresh();
    store.db.exec("DELETE FROM topups; DELETE FROM ledger;");
    store.startShift("w_rina", T0);
    await expect(
      store.requestPayout("w_rina", 100_000, "k1", new FakeRail(), T0 + HOUR),
    ).rejects.toMatchObject({ code: "not_funded" });
  });

  it("pays once per idempotency key, even under a double tap", async () => {
    const store = fresh();
    const rail = new FakeRail();
    store.startShift("w_rina", T0);

    const [a, b] = await Promise.all([
      store.requestPayout("w_rina", 500_000, "same-key", rail, T0 + HOUR),
      store.requestPayout("w_rina", 500_000, "same-key", rail, T0 + HOUR),
    ]);

    expect(a.id).toBe(b.id);
    expect(rail.calls).toBe(1);
    expect(store.workerState("w_rina", T0 + HOUR).paidSen).toBe(500_000);
    expect(store.floatBalance("emp_sari")).toBe(150_000_000 - 500_000);
  });

  it("rejects an idempotency key reused for a different amount", async () => {
    const store = fresh();
    const rail = new FakeRail();
    store.startShift("w_rina", T0);
    await store.requestPayout("w_rina", 500_000, "reused", rail, T0 + HOUR);

    await expect(
      store.requestPayout("w_rina", 700_000, "reused", rail, T0 + HOUR),
    ).rejects.toMatchObject({ code: "idempotency_conflict" });
    expect(rail.calls).toBe(1);
    expect(store.workerState("w_rina", T0 + HOUR).paidSen).toBe(500_000);
  });

  it("reports a failed payout as failed when its key is replayed", async () => {
    const store = fresh();
    store.startShift("w_rina", T0);
    await expect(
      store.requestPayout("w_rina", 500_000, "k-failed", new FakeRail(true), T0 + HOUR),
    ).rejects.toMatchObject({ code: "rail_failed" });

    // A retry of a failed intent must never come back as a paid receipt.
    await expect(
      store.requestPayout("w_rina", 500_000, "k-failed", new FakeRail(), T0 + HOUR),
    ).rejects.toMatchObject({ code: "rail_failed" });
    expect(store.workerState("w_rina", T0 + HOUR).paidSen).toBe(0);
    expect(store.health().ok).toBe(true);
  });

  it("reverses the ledger when the rail fails", async () => {
    const store = fresh();
    store.startShift("w_rina", T0);

    await expect(
      store.requestPayout("w_rina", 500_000, "k1", new FakeRail(true), T0 + HOUR),
    ).rejects.toMatchObject({ code: "rail_failed" });

    const state = store.workerState("w_rina", T0 + HOUR);
    expect(state.availableSen).toBe(2_400_000); // nothing was lost
    expect(state.paidSen).toBe(0);
    expect(store.floatBalance("emp_sari")).toBe(150_000_000);
    expect(state.history[0].status).toBe("failed");
    expect(store.health().ok).toBe(true);
  });

  it("settles the remainder when the shift ends, exactly once", async () => {
    const store = fresh();
    const rail = new FakeRail();
    store.startShift("w_rina", T0);
    store.stopShift("w_rina", T0 + HOUR);

    const settled = await store.settleShift("w_rina", rail, T0 + HOUR);
    expect(settled?.kind).toBe("settle");
    expect(settled?.amountSen).toBe(2_400_000);

    const again = await store.settleShift("w_rina", rail, T0 + HOUR);
    expect(again).toBeNull();
    expect(rail.calls).toBe(1);
  });

  it("keeps the books honest", async () => {
    const store = fresh();
    const rail = new FakeRail();
    store.startShift("w_rina", T0);
    await store.requestPayout("w_rina", 250_000, "k1", rail, T0 + HOUR);
    await store.requestPayout("w_rina", 250_000, "k2", rail, T0 + HOUR);
    store.stopShift("w_rina", T0 + HOUR);
    await store.settleShift("w_rina", rail, T0 + HOUR);

    const health = store.health();
    expect(health.checks.filter((c) => !c.ok)).toEqual([]);
    expect(health.ok).toBe(true);
    expect(store.workerState("w_rina", T0 + HOUR).availableSen).toBe(0);
  });

  it("does not pay a worker who never clocked in", async () => {
    const store = fresh();
    await expect(
      store.requestPayout("w_rina", 10_000, "k1", new FakeRail(), T0 + HOUR),
    ).rejects.toBeInstanceOf(DomainError);
  });

  it("clocking in twice is a double tap, not an error", () => {
    const store = fresh();
    const first = store.startShift("w_rina", T0);
    const second = store.startShift("w_rina", T0 + 5_000);
    expect(second.id).toBe(first.id);
    expect(second.startedAt).toBe(first.startedAt);
  });
});

describe("http status mapping", () => {
  it("never turns a domain failure into a 500", () => {
    // A 400 that becomes a 500 is a bug a worker sees on screen.
    expect(statusForCode("over_earned")).toBe(400);
    expect(statusForCode("invalid_amount")).toBe(400);
    expect(statusForCode("not_found")).toBe(404);
    expect(statusForCode("not_funded")).toBe(409);
    expect(statusForCode("rail_failed")).toBe(502);
    expect(statusForCode("something_new")).toBe(400);
    for (const status of Object.values(STATUS_BY_CODE)) {
      expect(status).toBeLessThan(600);
    }
  });

  it("rejects a body that is valid JSON but not an object", () => {
    // `null` parses, then reading a field off it throws, and that throw used to
    // leave the route as a 500 instead of a 400.
    for (const body of [null, [1, 2], "5000", 42, true]) {
      expect(() => asJsonObject(body)).toThrow(DomainError);
    }
    expect(asJsonObject({ amountRupiah: 5 })).toEqual({ amountRupiah: 5 });
  });
});

describe("store: seed", () => {
  it("opens the demo on a live shift with real earnings", () => {
    const db = openDb(":memory:");
    const store = new Store(db);
    store.seed(T0);

    const shift = store.openShift("w_rina");
    expect(shift).not.toBeNull();
    const state = store.workerState("w_rina", T0);
    expect(state.availableSen).toBeGreaterThan(0);
    // 90 minutes at Rp 24.000/h is Rp 36.000.
    expect(state.availableSen).toBe(3_600_000);
  });

  it("closes a shift that has run past the maximum", () => {
    const db = openDb(":memory:");
    const store = new Store(db);
    store.seed(T0);
    const state = store.workerState("w_rina", T0 + 20 * HOUR);
    expect(state.shift).toBeNull();
    expect(state.earnedSen).toBe(28_800_000); // capped at twelve hours
  });

  it("points Rina at a real node when CAIR_DEMO_PUBKEY is set", () => {
    const pubkey = "024bd7208406f222c8e7c9c747eafb3e826d8f35fab343e4085af9355accb05563";
    process.env.CAIR_DEMO_PUBKEY = pubkey;
    try {
      const db = openDb(":memory:");
      const store = new Store(db);
      store.seed(T0);
      expect(store.getWorker("w_rina")?.pubkey).toBe(pubkey);
      // Only the demo worker is pointed at a node; nobody else can be paid out.
      expect(store.getWorker("w_dwi")?.pubkey).toBeNull();
    } finally {
      delete process.env.CAIR_DEMO_PUBKEY;
    }
  });
});

describe("rail: fnn", () => {
  it("refuses a float top-up instead of crediting an unpaid invoice", async () => {
    const rail = new FnnRail("http://127.0.0.1:1");
    await expect(
      rail.deposit({ employerId: "emp_sari", amountSen: 100, reference: "test" }),
    ).rejects.toThrow(/simulated in this build/);
  });
});

describe("rail: simulated one-shot failure", () => {
  const request = {
    workerId: "w_rina",
    amountSen: 500_000,
    reference: "test",
    targetPubkey: null,
  };

  it("fails exactly one payout and then recovers", async () => {
    const rail = new SimulatedRail({ minLatencyMs: 0, maxLatencyMs: 0 });
    rail.armFailureOnce();
    expect(rail.failureArmed()).toBe(true);
    expect((await rail.status()).failureArmed).toBe(true);

    await expect(rail.payout(request)).rejects.toThrow(/simulated channel failure/);
    expect(rail.failureArmed()).toBe(false);
    expect((await rail.status()).failureArmed).toBe(false);

    const paid = await rail.payout(request);
    expect(paid.txRef).toMatch(/^0x[0-9a-f]{64}$/);
  });

  it("reverses the reservation, restores the float, and lets a retry pay", async () => {
    const store = fresh();
    const rail = new SimulatedRail({ minLatencyMs: 0, maxLatencyMs: 0 });
    store.startShift("w_rina", T0);
    rail.armFailureOnce();

    await expect(
      store.requestPayout("w_rina", 500_000, "fail-once", rail, T0 + HOUR),
    ).rejects.toMatchObject({ code: "rail_failed" });

    let state = store.workerState("w_rina", T0 + HOUR);
    expect(state.availableSen).toBe(2_400_000);
    expect(state.paidSen).toBe(0);
    expect(state.inFlightSen).toBe(0);
    expect(state.history[0]).toMatchObject({ status: "failed", amountSen: 500_000 });
    expect(store.floatBalance("emp_sari")).toBe(150_000_000);
    expect(store.health().ok).toBe(true);

    const paid = await store.requestPayout(
      "w_rina",
      500_000,
      "retry-after-fail",
      rail,
      T0 + HOUR,
    );
    expect(paid.status).toBe("paid");

    state = store.workerState("w_rina", T0 + HOUR);
    expect(state.paidSen).toBe(500_000);
    expect(state.availableSen).toBe(1_900_000);
    expect(store.floatBalance("emp_sari")).toBe(150_000_000 - 500_000);
    expect(store.health().ok).toBe(true);
    expect(state.history.find((h) => h.id !== paid.id)?.status).toBe("failed");
  });
});

describe("withdrawal intent key", () => {
  it("reuses the key for a retry of the same worker and amount", () => {
    let n = 0;
    const makeKey = () => `key-${++n}`;
    const first = keyForWithdrawal(null, "w_rina", 750_000, makeKey);
    expect(first.key).toBe("key-1");

    const retry = keyForWithdrawal(first, "w_rina", 750_000, makeKey);
    expect(retry).toBe(first);
    expect(retry.key).toBe("key-1");
    expect(n).toBe(1);

    const differentAmount = keyForWithdrawal(first, "w_rina", 800_000, makeKey);
    expect(differentAmount.key).toBe("key-2");
    const differentWorker = keyForWithdrawal(first, "w_dwi", 750_000, makeKey);
    expect(differentWorker.key).toBe("key-3");
  });
});

describe("store: employer view", () => {
  it("shows the float, active staff and today's payouts", async () => {
    const store = fresh();
    const rail = new FakeRail();
    store.startShift("w_rina", T0);
    await store.requestPayout("w_rina", 300_000, "k1", rail, T0 + HOUR);

    const view = store.employerView("emp_sari", T0 + HOUR);
    expect(view.employer.name).toBe("Bu Sari Laundry");
    expect(view.workers).toHaveLength(6);
    expect(view.activeCount).toBe(1);
    expect(view.paidTodaySen).toBe(300_000);
    expect(view.floatSen).toBe(150_000_000 - 300_000);
  });

  it("counts today's payouts from midnight WIB, not the server's local midnight", async () => {
    const store = fresh();
    const rail = new FakeRail();
    const lateWib = Date.UTC(2026, 11, 16, 16, 30); // 23:30 WIB, 16 Dec
    const afterMidnight = Date.UTC(2026, 11, 16, 17, 30); // 00:30 WIB, 17 Dec
    expect(startOfWibDay(lateWib)).toBe(Date.UTC(2026, 11, 15, 17, 0));

    store.startShift("w_rina", lateWib - HOUR);
    await store.requestPayout("w_rina", 300_000, "k-wib", rail, lateWib);
    expect(store.employerView("emp_sari", lateWib).paidTodaySen).toBe(300_000);
    expect(store.employerView("emp_sari", afterMidnight).paidTodaySen).toBe(0);
  });
});
