/**
 * End-to-end smoke test against a running server.
 *
 *   npm run dev          (in one terminal)
 *   node scripts/smoke.mjs
 *
 * It proves the parts that are easy to claim and hard to do: a double tap pays
 * once, an over-withdrawal is refused, the books balance, and a shift settles
 * exactly once.
 */
const base = process.env.CAIR_BASE ?? "http://127.0.0.1:3000";

let failures = 0;

function check(name, condition, detail = "") {
  const mark = condition ? "PASS" : "FAIL";
  if (!condition) failures += 1;
  console.log(`${mark}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function json(path, init) {
  const res = await fetch(base + path, init);
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

async function post(path, payload) {
  return json(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log(`Smoke test against ${base}\n`);

  const boot = await json("/api/bootstrap");
  check("bootstrap answers", boot.status === 200);
  check("demo shop is seeded", (boot.body?.workers?.length ?? 0) === 6);

  await post("/api/demo/reset", {});
  const reset = await json("/api/health");
  check("books balance after reset", reset.body?.ok === true);

  const started = await post("/api/worker/w_rina/shift", { action: "start" });
  check("shift starts", started.status === 200 && started.body?.shift !== null);

  const startedAgain = await post("/api/worker/w_rina/shift", { action: "start" });
  check(
    "clocking in twice returns the same shift",
    startedAgain.status === 200 && startedAgain.body?.shift?.id === started.body?.shift?.id,
  );

  await sleep(6000);

  const state = await json("/api/worker/w_rina");
  check("earnings accrue while working", (state.body?.availableSen ?? 0) > 0, `${state.body?.availableSen} sen`);

  const available = state.body.availableSen;
  const amount = Math.min(available, 5000);

  const first = await post("/api/worker/w_rina/payout", {
    amountSen: amount,
    idempotencyKey: `smoke-${Date.now()}`,
  });
  check("payout succeeds", first.status === 200 && first.body?.payout?.status === "paid");

  await sleep(2500);
  const fresh = await json("/api/worker/w_rina");
  const doubleAmount = Math.min(fresh.body.availableSen, 1000);

  const key = `smoke-double-${Date.now()}`;
  const [a, b] = await Promise.all([
    post("/api/worker/w_rina/payout", { amountSen: doubleAmount, idempotencyKey: key }),
    post("/api/worker/w_rina/payout", { amountSen: doubleAmount, idempotencyKey: key }),
  ]);
  check(
    "a double tap pays once",
    a.status === 200 && b.status === 200 && a.body.payout.id === b.body.payout.id,
    a.status !== 200 ? a.body?.error?.message : `ids ${a.body?.payout?.id === b.body?.payout?.id ? "match" : "differ"}`,
  );

  const tooMuch = await post("/api/worker/w_rina/payout", {
    amountSen: 99_999_999,
    idempotencyKey: `smoke-over-${Date.now()}`,
  });
  check(
    "over-withdrawal is refused",
    tooMuch.status === 400 && tooMuch.body?.error?.code === "over_earned",
    tooMuch.body?.error?.message,
  );

  const stopped = await post("/api/worker/w_rina/shift", { action: "stop" });
  check("shift settles on stop", stopped.status === 200 && stopped.body?.settled?.kind === "settle");

  const after = await json("/api/worker/w_rina");
  check("nothing is left owed", after.body?.availableSen === 0);

  const health = await json("/api/health");
  check("books still balance", health.body?.ok === true);
  for (const entry of health.body?.health?.checks ?? []) {
    console.log(`      ${entry.ok ? "ok  " : "fail"} ${entry.name}: ${entry.detail}`);
  }

  await post("/api/demo/reset", {});
  console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
