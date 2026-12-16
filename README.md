<p align="center">
  <img src="docs/cair-logo.png" alt="Cair" width="484">
</p>

# Cair: gaji yang cair saat kamu kerja

**Earned wage, streaming to the minute, on Fiber Network.**

**The name.** *Cair* is Indonesian for liquid; of money it also means paid out.
*Gaji cair* is wages that have landed, *mencairkan* is to cash out, and the tagline
*Gaji yang cair saat kamu kerja* means "wages that become liquid while you work."
Earnings are made every second, the weekly payroll cycle keeps them frozen, and Cair
makes what has already been earned liquid the moment it is earned.

**Live demo:** <https://use-cair.vercel.app>. **Code:** <https://github.com/topmember-build/cair>. **Video (1:45):** <https://youtu.be/yhuWsEsiudg>

[![ci](https://github.com/topmember-build/cair/actions/workflows/ci.yml/badge.svg)](https://github.com/topmember-build/cair/actions/workflows/ci.yml)

**Proof:** <https://use-cair.vercel.app/proof> puts the simulated hosted demo next
to the real testnet takes: the video, payment hashes, channel balance moves, and
the boundary of what they do not prove.

**Real testnet proof:** three fnn v0.10.1 nodes, two funded CKB channels, a direct
keysend and a routed keysend (A -> B -> C), both fee 0. Hashes, balances and
screenshots: [`docs/fiber-proof.md`](docs/fiber-proof.md). The video take is a third
run: Rp 10.000, 0,38 s, hash `0xd85b...`, recorded in
[`docs/proof/video-take.json`](docs/proof/video-take.json). The hosted demo runs the
simulated rail and labels it.

A worker at a laundry earns Rp 16.000 in forty minutes. Moving that amount through
a bank or e-wallet costs a flat Rp 2.500-6.500, 16 to 41 percent of the money. So
wages batch into a weekly payout, and when cash runs out mid-cycle the worker
borrows from an online lender or from the boss.

Cair removes the batch. Staff clock in, earnings accrue per second against a float the
employer has already set aside, and any part of what has been earned can be settled to
the worker's Fiber node in under a second, for nothing. In this build the float is
seeded for the take; the real top-up is road map.

> A Rp 10.000 withdrawal costs Rp 2.500-6.500 on an agent or e-wallet rail. On Fiber it
> costs Rp 0. That is not a cheaper payment. It is a payment that was previously
> impossible, and it is the whole reason this product can exist now.

---

## Demo

<p align="center">
  <img src="docs/proof/worker-receipt.png" alt="Cair worker wallet after a testnet payout" width="49%">
  <img src="docs/proof/employer-console.png" alt="Cair owner console for the same payout" width="49%">
</p>

Left: the worker wallet after a real testnet payout. Right: the owner console for the
same payment. The hosted demo at <https://use-cair.vercel.app> runs the simulated rail
and labels it; these two screens are from the local fnn run.

The demo copy is bilingual on purpose: Indonesian headings and labels where the
product talks to a worker or an owner, English explanatory copy so a judge can follow
the argument. Full Indonesian copy is road map, not a claim.

| Surface | Path | What to do |
| --- | --- | --- |
| Owner console | `/employer` | Top up the float, watch six staff accrue, see the cash-flow feed |
| Worker wallet | `/worker` | Clock in, watch the counter tick, tap a chip or type any rupiah amount, withdraw |

A 90-second path:

1. `/employer`: float is Rp 1.500.000. Press **+ Rp 500.000**. On the default
   simulated rail the ledger and the cash-flow feed update from a simulated rail call;
   on the fnn rail the same button refuses, because there is no employer-side node to
   pay a top-up invoice.
2. `/worker?w=w_rina`: press **Mulai kerja** if Rina is off shift.
3. Watch *Bisa ditarik sekarang* climb. Tap a chip or type any rupiah amount up to
   what is available, then tap **Tarik**.
4. The payment lands, the receipt shows the rail latency, and the employer's feed
   shows the outgoing payment.
5. Press **Selesai kerja & cairkan sisa**: the remainder settles in one final payment.
6. Test the reversal: in `/employer`, press **Uji: gagalkan penarikan berikutnya**. The
   card shows **AKAN GAGAL** and the worker screen shows an amber notice. Withdraw in
   `/worker?w=w_rina`: the rail refuses, the reservation reverses, the worker's available
   balance and the float stay whole, a failed row stays in both histories, and the next
   withdrawal succeeds. The switch is one-shot and simulated-rail only.

**One shared instance.** Every visitor to the hosted demo changes the same ledger, so
another visitor's top-up, withdrawal or armed test persists until a new server instance
starts. The hosted database is temporary and reseeds a new instance; the Dockerfile plus
a volume is the persistent path. If Rina is off shift, press **Mulai kerja**.

**Reset** between local takes: `POST /api/demo/reset` (button at the bottom of the
console when reset is enabled). It is on in development and off in production unless
`CAIR_ALLOW_RESET=1`, so a visitor cannot wipe a judge's demo. The demo shop seeds with
a funded float and Rina already ninety minutes into a shift, so `/worker` opens on a
live balance rather than a zero. A shift that runs past twelve hours is closed at the
cap rather than accruing for ever.

`node scripts/smoke.mjs` exercises the whole flow against a running server and prints a
pass/fail line for each property that is easy to claim and hard to get right.

---

## What is real, and what is not

We would rather be believed than impressive.

| Real | Simulated / road-map (labelled in the UI) |
| --- | --- |
| Per-second accrual, one pure function shared by screen and server | Fiat cash-out to a bank or e-wallet (needs a licensed disbursement partner) |
| Double-entry ledger in integer sen, with a live invariant check | The employer's bank top-up (the seeded float is the starting point; on the fnn rail a top-up refuses rather than credit an unpaid invoice) |
| Checks, reservation and ledger entry in one `BEGIN IMMEDIATE` transaction before the rail call, so two taps or two processes can never spend the same rupiah | KYC / identity |
| Idempotent payouts and top-ups, a reversal path when the rail refuses, and hash-based reconciliation when the outcome is unknown | Worker's browser-hosted Fiber node (COOP/COEP headers are scoped to the worker and owner pages as groundwork; the node and its adapter are not shipped) |
| The `PaymentRail` boundary, and an fnn adapter that settled real keysends on funded CKB testnet channels: a direct payment `0x25c3...` and a routed A -> B -> C payment `0x7f3a...` through a forwarder that ended net zero, both fee `0x0` | Pathfinding across independent operators, mainnet, fiat cash-out, KYC, and a worker-hosted browser node |

The UI renders a **SIMULATED RAIL** badge on every screen that moves money. With
`CAIR_RAIL=fnn` it reports what the node actually says: **FIBER TESTNET / n CHANNELS**,
**FIBER / NO CHANNEL**, or **FIBER UNREACHABLE**.

---

## How Fiber is used

```
   employer console
        |
        |  float deposit: an invoice the employer's side pays
        |  (roadmap: this build starts from a seeded float)
        v
   +---------------------------+
   | hub node: fnn v0.10.1     |
   | + double-entry ledger     |
   +---------------------------+
        |
        |  keysend, any amount, any time
        |  shift-end settlement
        v
   worker's node
   worker wallet (web app). A browser-hosted node is road map.
```

* **Channels**: the employer's float lives on a channel to the hub. The float is the
  reserve: wages are backed before they are earned, which is why this is settlement and
  not lending.
* **Invoices**: a top-up is designed as an invoice the employer's side pays. This
  build has no employer-side node, so `FnnRail.deposit` refuses rather than crediting
  an invoice nobody paid; the demo starts from a seeded float.
* **Keysend**: a withdrawal is a payment to the worker's own pubkey with no invoice
  round-trip, because a worker should not have to be online to be paid.
* **Idempotency + reservation**: the balance checks, the payout row and the ledger entry
  are written in one `BEGIN IMMEDIATE` transaction *before* the rail call. A refusal
  reverses it and leaves an auditable failed payment; a timeout is different (next bullet).
  A key replayed with the same amount returns the original payment, except that a failed
  payment reports the failure rather than a paid receipt; a key reused for a different
  amount is a 409, never a silent "already paid" for the wrong amount. The browser keeps
  one key per withdrawal intent across retries, so a response lost after the rail paid is
  replayed instead of paying twice.
* **Unknown outcomes are reconciled, never guessed**: if the node does not answer, or a
  payment is still in flight at the deadline, `FnnRail` raises `RailUnknownError` with the
  payment hash. The payout stays `paying` with its reservation intact, `/api/health` fails
  closed, and `POST /api/payouts/:id/reconcile` asks the node (`get_payment`) whether the
  payment landed before anything is settled or reversed. Reversing on a timeout would be a
  guess, and a retry with a fresh key could pay twice.
* **UDT**: the adapter sends the ledger's integer as the asset's smallest unit; there is no
  FX conversion in this build (1 sen = 1 unit, the mapping the CKB testnet proof discloses).
  `RUSD` is a testnet asset script, not a priced unit.

`FnnRail` is the only place that knows RPC method names or payload shapes. If the node
disagrees with us, exactly one file changes.

**This adapter has settled real payments on testnet.** On 14 December 2026 three fnn
v0.10.1 nodes opened two 600 CKB channels (A funded 500 to B, B funded 500 to C, each
acceptor reserved 100). Cair paid Rina twice. The direct keysend to B was Rp 25.000:
hash `0x25c3cc00...20949b2f`, status `Success`, fee `0x0`, 144 ms. The routed payment
to C, which has no channel to A, was also Rp 25.000: hash `0x7f3a8789...ccb3121196`,
`Success`, fee `0x0`, 455 ms, with B forwarding and ending net zero. B's forwarding
fee on B-C was set to zero for this run; the default 0.1 percent would be paid by the
sender, never the worker. Both runs moved exactly 2.500.000 shannons on every channel.
Receipts, both owner feeds and the raw
node values are in [`docs/proof/`](docs/proof/); the full record, including what it
does not prove, is in [`docs/fiber-proof.md`](docs/fiber-proof.md). After the
reconciliation changes the same adapter and channels were run again on 16 December
2026: Rp 25.000 keysend, hash `0x26e6f2c8...fd320fb2`, `Success`, fee `0x0`, 200 ms,
and the A-B channel moved by exactly 2.500.000 shannons (section 10 of the proof).

The hosted demo stays on `SimulatedRail` because no Fiber node is reachable from
Vercel. The badge on every screen says which rail moved the money.

What the proof does not cover: mainnet, fiat cash-out, a worker-hosted browser node, or
routing across independent operators. All three nodes are local processes we run. Those
are roadmap, not claims. Check a node yourself with:

```bash
npm run rail:check
npm run rail:check -- --pay <pubkey> 1000   # dry run: proves the payload, moves nothing
```

---

## Running it

Node 24 or newer (CI runs Node 24; the fresh-clone check below ran Node v26.13.0).
No database or external service is needed.

```bash
npm install
npm test                 # 44 tests: ledger, accrual, payout invariants, rails
npm run dev              # http://localhost:3000
node scripts/smoke.mjs   # in a second terminal, against the dev server
npm run build            # production build
npm start                # serve the production build on :3000
```

Verified from a fresh clone of `main` on 16 December 2026: `npm install`,
`npm test` (44/44), `npm run build`, and `node scripts/smoke.mjs` against
`npm run dev` all pass. The smoke script needs the dev server running; it resets
the local demo database at the end.

Environment:

| Variable | Default | Meaning |
| --- | --- | --- |
| `CAIR_RAIL` | `simulated` | `simulated` or `fnn` |
| `CAIR_DB` | `.data/cair.db` | SQLite file |
| `CAIR_SIM_FAIL_RATE` | `0` | Optional failure rate for the simulated rail; the console button is the one-shot test |
| `FNN_RPC_URL` | `http://127.0.0.1:8227` | Node JSON-RPC |
| `FNN_ASSET` | `ckb` | `RUSD` or `ckb`; anything else needs `FNN_UDT_SCRIPT` |
| `FNN_UDT_SCRIPT` | none | Type script JSON for a UDT `FNN_ASSET` does not know |
| `FNN_HUB_PUBKEY` | none | Node id used when `node_info` does not report one |
| `CAIR_SIM_MIN_MS` / `CAIR_SIM_MAX_MS` | `190` / `480` | Simulated latency range |
| `CAIR_DEMO_PUBKEY` | none | Seed the demo worker's pubkey (use the fnn peer id for a local proof) |

With a real node: run `fnn v0.10.1`, fund both nodes from `faucet.nervos.org`, open a
channel of at least 500 CKB from the hub, fund the peer with 100 CKB for its reserve,
then start with `CAIR_RAIL=fnn`. `scripts/fiber-open-channel.mjs` does the peer, open and
`ChannelReady` wait; `docs/fiber-node.md` lists the protocol quirks. For a routed run,
run a third node and open a second channel from the first peer (its JSON-RPC moves to
8237); `docs/fiber-proof.md` section 4 records the run and every balance move.

---

## Money rules

1. **Integer sen, never floats.** `src/lib/money.ts` is the only formatter.
2. **Accrual is a pure function.** `src/lib/accrual.ts`: no timers, no writes per second,
   same code on both sides of the wire.
3. **Check and reserve under one write lock, then pay, then confirm.** The order is the
   safety property; see `requestPayout` in `src/lib/store.ts`.
4. **A payout needs two yeses:** earned wages *and* a funded float. This is what keeps a
   settlement product from quietly becoming a credit product.
5. **Every refusal is reversible and visible.** A refused payment restores the float and
   stays in history marked failed. An unanswered payment is not a refusal: it stays in
   flight with its hash until the rail is asked what happened.
6. **Reconcile, do not guess.** A payout with an unknown outcome leaves `paying` only
   through `reconcilePayout` and the node's own answer.

`GET /api/health` recomputes `float = top-ups - settled payouts`, checks that no worker is
paid or reserved more than earned and that every settled payout carries a rail reference,
and refuses to call the books healthy if a payment is stuck in flight. It also reports
`stats` (settled count, volume, last payout time) and `database`: `file` on a machine with
a disk, `temporary` on a serverless host. The console says when the shop will reseed on a
new instance; the Dockerfile plus a volume is the persistent path.

---

## Layout

```
src/
  app/
    page.tsx                 landing
    employer/page.tsx        owner console
    worker/page.tsx          worker wallet
    api/...                  route handlers (bootstrap, employer, worker, health, reset)
    icon.svg                 favicon (the mark on an ink squircle)
    opengraph-image.png      social card, 1200x630, from the real display font
    manifest.ts              web app manifest metadata (no service worker shipped)
  components/
    CairMark.tsx             the drop mark, one path
    CairLogo.tsx             mark plus wordmark
    RailBadge.tsx            the honesty switch
  lib/
    money.ts                 integer sen, formatting
    accrual.ts               pure accrual
    store.ts                 ledger, payouts, invariants
    rail.ts                  PaymentRail + SimulatedRail + FnnRail
    db.ts                    SQLite schema
tests/core.test.ts           30 tests: money, accrual, ledger, idempotency, rail failure
tests/payout.test.ts         cross-connection reservation, unknown-state reconciliation, health, top-up keys
tests/rail.test.ts           FnnRail against a stub node: polling, refusal, timeout, lookup
docs/gtm.md                  first-1,000-users plan (targets and assumptions, not results)
```

---

## Roadmap

**Next 90 days.** Worker-hosted browser node by default; employer verifies staffing via
a QR at the shop; disbursement partner for fiat cash-out; payroll/timesheet import.

**Next 12 months.** The flywheel: if the merchants a worker already visits accept Fiber,
the worker never cashes out at all. Payroll flows in, spending flows out, and the float
becomes a closed local loop instead of a withdrawal.

**Business model.** The employer pays Rp 5.000 per active worker per month, or 0.5% of
withdrawn volume, whichever is greater. Workers never pay.

For a 10-person laundry at Rp 24.000 an hour, six hours a day, 25 days, with 60 percent
of wages withdrawn through Cair: price is **Rp 108.000 a month** (0.5 percent of
Rp 21.600.000 withdrawn), against Rp 50.000 at the floor. The same staff would spend up
to Rp 200.000 a month cashing out eight times each at Rp 2.500. At 100 percent
withdrawal, price is Rp 180.000, still below that cash-out cost. A routed payment can
carry a 0.1 percent forwarding fee (Rp 21.600 at this volume), paid by the employer and
never deducted from the wage; a direct keysend costs zero. Hosting, support and
compliance are not in that arithmetic and are not claimed as margin.

**Regulatory position.** Cair is settlement, not credit: the float is reserved before
work, the worker pays no fee or interest, and Cair does not advance its own money. Fiat
disbursement and stored balances would sit under a licensed e-money or disbursement
partner, with the employer float segregated and KYC/AML owned by that partner. That path
needs counsel before a live pilot; it is not claimed here.
