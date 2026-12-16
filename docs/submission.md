# Cair: submission packet

*Copy-paste source for the CKBoost form. Every claim here is one we can defend on
the call; where we are estimating, we say so.*

*Submit on CKBoost, Quest 3 (Project submission), by Friday 18 December 2026,
23:59 UTC (Saturday 19 December, 06:59 WIB).*

---

## 1. Project summary

### Project description (paste into the CKBoost form)

Cair pays informal shift workers in Indonesia the wages they have already earned, the
moment they earn them, over Fiber Network: any amount, any time, at zero fee to the
worker.

A worker in a Bandung laundry earns Rp 24.000 an hour. Forty minutes into a shift she has
earned Rp 16.000. Moving that amount through an e-wallet or a bank costs a flat
Rp 2.500-6.500, 16 to 41 percent of the money. So her wages batch into a weekly payout,
and when cash runs out mid-week she borrows. Cair removes the batch: the employer
pre-funds a float, wages accrue per second against it, and any part of what has been
earned settles to the worker's own Fiber node in under a second. It is settlement, not a
loan. The money is reserved before the work happens, so there is no credit risk, no
interest and no lending licence.

The name carries the idea. In Indonesian, cair means liquid; of money it also means paid
out. Gaji cair is wages that have landed, mencairkan is to cash out, and the tagline
"Gaji yang cair saat kamu kerja" means "wages that become liquid while you work."
Earnings are made every second, but the weekly payroll cycle keeps them frozen; Cair makes
what has already been earned liquid the moment it is earned.

Live demo (simulated rail): https://use-cair.vercel.app. Real testnet proof:
https://use-cair.vercel.app/proof. Code: https://github.com/topmember-build/cair.
Video (1:45): https://youtu.be/yhuWsEsiudg.

**Supporting detail for longer answers.**

**Cair** pays informal shift workers the wages they have already earned, the moment they
earn them, over Fiber Network: any amount, any time, for nothing.

A worker in a laundry in Bandung earns Rp 24.000 an hour. Forty minutes into a shift she
has earned Rp 16.000. Moving that amount through an e-wallet or a bank costs a flat
Rp 2.500-6.500 (agent and interbank rates), 16 to 41 percent of the money. So her wages
batch into a weekly payout, and when cash runs out on a Wednesday she borrows from an
online lender at a rate that eats the next two weeks.

Cair removes the batch. The employer funds a float up front. Staff clock in; wages accrue
per second against that float; any part of what has been earned settles to the worker's
own Fiber node in under a second, at zero fee. It is a settlement product, not a loan. The money is reserved before the work happens, so there is no credit risk, no interest and
no lending licence.

**The point is not a cheaper payment. It is a payment that was previously impossible.**
A fixed per-transaction fee makes micro-settlement economically absurd. Payment channels
change the shape of the cost curve: the ten-thousandth payment of the day costs the same
as the first: nothing.

**Try it.** Video (1:45): <https://youtu.be/yhuWsEsiudg>. Code:
<https://github.com/topmember-build/cair>. Live demo:
<https://use-cair.vercel.app>, with the testnet proof at
<https://use-cair.vercel.app/proof>. Open `/employer` and `/worker`. No login, no
setup: the demo opens on a funded shop with a worker already mid-shift.

**The name.** *Cair* is Indonesian for liquid; of money it also means paid out.
*Gaji cair* is wages that have landed, *mencairkan* is to cash out, and the tagline
*Gaji yang cair saat kamu kerja* means "wages that become liquid while you work."
The product keeps the same double meaning: earnings are made every second, but the
weekly payroll cycle keeps them frozen, and Cair makes what has already been earned
liquid the moment it is earned.

**Hosted demo caveat.** The public demo is one shared instance on a temporary
per-instance database. Every visitor changes the same ledger, so another visitor's
top-up, withdrawal or armed test persists until a new server instance reseeds the shop.
If Rina is off shift when you open `/worker`, press **Mulai kerja**.

**Proof.** A 2.500.000 shannon keysend settled on a funded CKB testnet channel between two
fnn v0.10.1 nodes, fee `0x0`, with the hash and screenshots in
[`docs/fiber-proof.md`](fiber-proof.md).

---

## 2. The problem, in numbers

| | |
| --- | --- |
| Informal workers in Indonesia | **85,73 juta** |
| Share of all employed (147,98 juta) | **57,93%** |
| Source | BPS *Keadaan Angkatan Kerja Indonesia*, August 2026 (released 5 November 2026): [BPS press releases](https://www.bps.go.id/id/pressrelease), reported with the full figures by [Kompas, 5 November 2026](https://money.kompas.com/read/2026/11/05/142612926/pekerja-formal-bertambah-410000-orang-tapi-pekerja-informal-masih-dominan) |

These are the people who are paid in cash, weekly, at the end of a shift, with no
payslip and no payroll system. They are not unbanked in the way development literature
means it: most have an e-wallet. They are *micro-transaction excluded*: the rails they
have work fine for Rp 100.000 and badly for Rp 16.000.

Three costs follow, and all three land on the worker:

1. **The fee.** Moving a small amount out of an e-wallet costs a flat Rp 2.500-6.500.
   On Rp 16.000 that is 16-41%.
2. **The wait.** Payroll runs weekly or monthly because each movement has a fee and a
   reconciliation cost. Money already earned is unavailable for days.
3. **The bridge.** To cover the gap, workers use *pinjol* (online lending) or borrow from
   the owner. Both convert a timing problem into a debt problem.

The employer has the mirror problem: reconciling daily cash wages across 3-50 staff,
with no audit trail, and a permanent risk of a cash box that does not match the hours
worked.

---

## 3. What we built

Two surfaces, one ledger, one rail.

| Surface | What it does |
| --- | --- |
| **Owner console** (`/employer`) | Fund the float on the simulated rail (the fnn rail refuses a top-up: no employer-side node yet), see who is on shift, watch wages accrue per worker, a live cash-flow feed of every movement in and out, and a one-shot failure button that arms the next simulated payout to fail so the reversal can be watched end to end. A health strip recomputes the books on every load, and a strip says when the demo data is per-instance. |
| **Worker wallet** (`/worker`) | Clock in, watch the balance climb by the second, withdraw any rupiah amount (tap a chip or type a custom amount up to what is available), and get a receipt with the payment hash and the rail latency. |
| **Landing** (`/`) | The argument: the fee comparison, the three-step model, and an explicit statement of what is real and what is simulated. |

A 90-second demo path:

1. `/employer`: float is Rp 1.500.000, Rina is 90 minutes into a shift and has earned
   Rp 36.000. Top up Rp 500.000 on the simulated rail; the ledger and the feed update.
   (On the fnn rail the top-up refuses: there is no employer-side node yet.)
2. `/worker?w=w_rina`: the balance is already live. Tap **Rp 10.000** (or type any
   amount up to what is available), tap **Tarik**.
3. Receipt: *"Rp 10.000 masuk dalam hitungan detik."* The owner's feed now shows the
   outgoing payment with the same tx hash.
4. **Selesai kerja & cairkan sisa**: the remainder settles in one final payment, and the
   worker's balance goes to zero with nothing owed.

The hosted demo is one shared instance: any visitor's changes persist in the same ledger
until a new server instance reseeds it, so if Rina is off shift, press **Mulai kerja**.

---

## 4. Why this needs Fiber specifically

We are not using Fiber as a settlement back-end for a conventional payroll app. The
product only exists because of the properties of a payment channel:

| Fiber property | What it unlocks for Cair |
| --- | --- |
| **No per-payment fee** | A Rp 5.000 withdrawal is economically viable. This is the whole product. |
| **Sub-second finality** | The worker sees money arrive while standing at the ironing board. A receipt that takes minutes is not a receipt. |
| **Keysend** | The worker does not need to be online, or to issue an invoice, to be paid. An employer pays a pubkey. |
| **Small amounts without rounding loss** | Cair stores money in 1/100 rupiah (`sen`). A shift-end remainder of Rp 37 does not have to be abandoned, and the adapter sends the integer as the asset's smallest unit (1 sen = 1 unit; no FX conversion is claimed in this build). |
| **A channel as a reserve** | The float is designed to be channel liquidity. In this build the float is seeded in the ledger and the testnet channel is funded separately; the proof and the video say so. Wages are backed *before* they are earned, which is what makes this settlement rather than credit. |

**Idempotency is a payment-rails problem, not a UI problem.** A worker on a bad
connection taps "Tarik" twice or retries after a lost response. Cair checks available
balance and reserves in one `BEGIN IMMEDIATE` transaction keyed on a client-generated
idempotency key, so the check runs under the same write lock as the insert. A retry with
the same key finds the existing row: a paid row is returned as-is, a failed row reports
the failure rather than a paid receipt, a row still in flight is not shown as a receipt,
and the UNIQUE index is the backstop against a concurrent insert. A test opens two
connections to one database file, holds the first rail call open, and proves the second
connection is refused instead of reserving the same wages. The browser keeps one key per
withdrawal intent across retries of the same worker and amount, so a response lost after
the rail paid is replayed instead of paying twice. If the rail refuses, the reservation is
reversed, the float is restored, and the failed payment stays visible in history. In the
hosted demo the owner console has a one-shot button, **Uji: gagalkan penarikan
berikutnya**, that forces the next simulated payout to fail so a judge can watch exactly
this path, including the successful retry.

**A timeout is not a refusal.** If the node does not answer, or a payment is still in
flight at the deadline, `FnnRail` raises `RailUnknownError` with the payment hash. The
payout stays `paying` with its reservation and hash intact, `/api/health` fails closed
and names it as awaiting reconciliation, and `POST /api/payouts/:id/reconcile` asks the
node (`get_payment`) whether the payment landed before anything is settled or reversed.
Reversing on a timeout would be a guess, and a retry with a fresh key could pay twice.
Top-ups accept the same kind of idempotency key. There are 44 tests, including the
cross-connection reservation, the timeout-then-reconcile paths, and the fnn adapter
against a stub node.

---

## 5. Market, go-to-market and PMF

**Beachhead.** Micro-employers with 3-50 staff in labour-intensive, cash-heavy,
high-turnover trades: laundries, cafes, salons, small restaurants, workshops. One owner,
one shop, a fixed set of hourly staff, a payroll that currently happens in cash on a
Saturday.

**Why this segment first.** They feel the pain weekly, they have no HR system to
integrate with, and the owner is the decision-maker; there is no procurement. They also
already keep a cash float; Cair replaces the cash box with a reserved float on a
channel, which is a smaller ask than it sounds. The top-up that moves the cash box into
the channel is the next integration, not this build.

### Market sizing (assumptions, not survey results)

The model is bottom-up and every assumption is written down so the first pilots can
falsify it.

| Layer | Calculation | Result |
| --- | --- | --- |
| TAM | 85.73M informal workers x Rp 2.0M average monthly wage (assumed range Rp 1.5-2.5M) x 12 | Rp 2,057T of annual wages; at 60% withdrawn and 0.5% pricing, a Rp 6.2T annual revenue pool |
| SAM | Assume 10% of informal workers (8.57M) are in 3-50 staff shops in the five beachhead trades in tier-1/2 cities; Rp 2.0M/month x 12 | Rp 206T of annual wages; at 60% withdrawn and 0.5%, a Rp 617B annual revenue pool |
| SOM (12 months) | 70 shops x 15 staff = 1,050 workers; Rp 3.6M monthly wage each; 60% withdrawn; 0.5% price | Rp 45.4B of annual wages; Rp 27.2B withdrawn; about Rp 136M annual revenue (Rp 11.3M/month) |

The 10% share, the Rp 2.0M average wage and the 60% withdrawal rate are hypotheses. The
BPS count is the only input observed from a national source; the rest is a model to test.

**Who pays.** The employer: **Rp 5.000 per active worker per month, or 0.5% of withdrawn
volume**, whichever is greater. Workers never pay. The pricing is deliberately below the
fee of a single e-wallet cash-out per worker per month, because the pitch is "you stop
paying to move money".

**Unit economics, one shop.** Ten staff, Rp 24.000 an hour, six hours a day, 25 days:
Rp 36.000.000 of wages a month. Assume 60 percent is withdrawn through Cair and the rest
is held to payday.

| Line | Month 1 | Basis |
| --- | ---: | --- |
| Wages paid through the shop | Rp 36.000.000 | 10 x 24.000 x 6 x 25 |
| Withdrawn through Cair | Rp 21.600.000 | 60 percent of wages |
| Cair price at the floor | Rp 50.000 | 10 x Rp 5.000 |
| Cair price at 0.5 percent | Rp 108.000 | 0.5 percent of withdrawn volume |
| **Price charged (greater)** | **Rp 108.000** | 0.30 percent of wages |
| Routing fee if every payment is routed, at 0.1 percent | Rp 21.600 | employer-side, assumed worst case |
| Worker cash-out cost avoided | up to Rp 200.000 | 10 workers x 8 withdrawals x Rp 2.500 |

At 100 percent withdrawal the price is Rp 180.000 (0.5 percent of wages), still below the
Rp 200.000 the same staff would spend cashing out eight times each. The direct rail fee
is zero; only a routed payment can carry the 0.1 percent forwarding fee, and it is paid
by the employer, never deducted from the wage. Hosting, support and compliance are not
in this table and are not claimed as margin.

**Regulatory path.** Cair is a settlement and payroll layer, not a lender: the float is
reserved before work, the worker pays no interest or fee, and Cair does not advance its
own money. Fiat disbursement and any stored balance would run through a licensed
e-money or disbursement partner, with the employer float held in a segregated account
and KYC/AML owned by that partner. The product is designed to slot under an existing
licence rather than to seek a lending one; that is a legal question to confirm with
counsel before a live pilot, not a claim in this submission.

**Distribution.** Three routes, in order of cost:

1. **Existing payroll and attendance tools** that serve small Indonesian businesses but
   have no payout rail. Cair is an API and a float account, not a competitor.
2. **Cooperatives and community groups** (koperasi, arisan networks) that already hold
   member float and settle it manually.
3. **Direct, through the trades.** Laundry and cafe owner groups on WhatsApp are dense and
   small; 20 shops in one kota is a reachable market for a founder-led launch.

**First 1,000 users: the plan (targets, not results).** The full plan is in
[`gtm.md`](gtm.md). In short: 70 shops of about 15 staff, one city at a time, starting in
Bandung. The funnel assumes 1,000 owners reached through trade WhatsApp groups, koperasi
and POS/payroll partners; 25 percent take a 20-minute demo; 40 percent of demos start a
30-day pilot; 70 percent of pilots convert. That is 250 demos and 100 pilots for 70 paying
shops. The first three pilots exist to measure the two uncertain rates (demo and
conversion) before any outreach spend. A worker counts as active at one withdrawal in the
last seven days; a shop counts as active at 60 percent of staff active plus one float
top-up in the last 30 days. Milestones: 3 pilot shops (45 workers) by day 30, 10 shops
(150 workers) by day 90, 30 shops (450 workers) by day 180, 70 shops (1,000 workers) by
day 365. Target CAC is at most Rp 500.000 per shop against about Rp 162.000 monthly
revenue per 15-staff shop at the 0.5 percent price.

**What we did not gather during the build window.** No customer interviews, surveys,
waitlist signups or pilot agreements. We did not have user conversations to report, and
we are not presenting desk research as field evidence. The list below is the research
plan for the first 30 days, not results.

**Evidence we would gather in the first 30 days** (explicitly hypotheses, not results):

- % of staff who withdraw at least once per shift cycle when the fee is zero
- median withdrawal size and the distribution of withdrawals per worker per week
- owner retention after the float runs down once (does the next top-up happen?)
- the share of withdrawals that become *spend* at a Cair merchant instead of a cash-out

**On the category.** Earned wage access is proven elsewhere (DailyPay, Even, Wagestream),
and the consistent finding is that the binding constraint is the cost of moving small
amounts, not demand. Those products charge the worker or the employer a per-transaction
fee to cover the rail. Cair's contribution is that on Fiber the rail cost goes to zero,
so the product can be free to the worker and cheap enough for a 10-person shop.

---

## 6. Competition and differentiation

The Fiber showcase field, as we read it, clusters into four shapes: **payment links**
(paylink, kirimfiber, sawerfiber), **merchant/QR settlement** (warungpay), **pooled
savings** (patungan, arisan), and **per-task payroll** (oru). Cair is the only one built
on **time-based earning**: a continuous accrual that any amount can be drawn against.

That difference is not cosmetic. A per-task model pays *after* a task is verified, which
is the same "wait for someone to approve" that workers already have. A time-based model
pays *while the work happens*, which means the worker never has to ask, and the employer
never has to approve anything. The float and the clock do it.

| | Cair | Per-task payroll (oru) | Payment link | Pooled savings |
| --- | --- | --- | --- | --- |
| When money moves | continuously, any amount | after task verification | on request | on cycle end |
| Minimum viable amount | ~Rp 1 | one task's value | sender's intent | contribution size |
| Who approves | nobody | client/agency | payer | group |
| Credit risk | none (pre-funded float) | none | none | none |
| Worker needs to be online | no (keysend) | yes | yes | yes |

---

## 7. Technical breakdown

**Stack.** Next.js 16 (App Router, React 19), TypeScript, hand-written CSS, `node:sqlite`
(Node 24), Vitest. No ORM, no component library, no external fonts, so the whole demo runs
from one `npm install`.

**Money.** Integer `sen`, 1/100 rupiah, everywhere. One formatter. A float never touches
the domain model; it is a bug if it does.

**Accrual.** A pure function of `(rate, shift window, now)` in `src/lib/accrual.ts`,
shared by the browser ticker and the server. Nothing is written per second; the ledger
only moves when money actually moves. A shift that runs past twelve hours is closed at
the cap rather than accruing for ever: a labour-protection default, not an accounting
convenience.

**The ledger.** Double-entry, in SQLite, with accounts for the employer float, the bank
side of a top-up, and wage expense (`expense:wage:employer:...`). `GET /api/health`
recomputes `float = top-ups - settled payouts` from the journal, checks that no worker is
paid or reserved more than earned and that every settled payout carries a rail reference,
and refuses to report healthy if a payment is stuck in flight or the books disagree. It
also reports `stats` (settled payouts, volume, last payout time). The employer console
shows the verdict on every load. A demo that lies about its own books is not a demo of an
accounting product.

**The payout path** (`requestPayout` in `src/lib/store.ts`):

```
BEGIN IMMEDIATE
  idempotency key found? -> return the existing row (or 409 / rail_failed)
  check available = earned - paid - inFlight   (all shifts, not just the open one)
  check float covers it
  INSERT payout (status = 'paying', idem_key UNIQUE)
  INSERT ledger entry (float -> expense:wage)
COMMIT
  rail.payout(amount, workerPubkey)     <- keysend, outside the transaction
    Success -> UPDATE payout (status = 'paid', tx_ref, latency)
    Refused -> BEGIN; UPDATE status = 'failed'; INSERT reversal; COMMIT
    Unknown -> keep 'paying' with the hash; POST /api/payouts/:id/reconcile asks
               the node (get_payment) and only then settles or reverses
```

The check-and-reserve ordering under one write lock is the safety property: it is what
stops two taps, or two processes sharing the database, from spending the same rupiah. A
regression test holds one connection's rail call open and proves a second connection is
refused. A key reused for a different worker or amount is a `409`; a replayed key for a
paid payout returns that payout, and for a failed payout reports the failure
(`502 rail_failed`) rather than a success receipt. A timeout returns `502 rail_unknown`
and is never reversed blindly. The owner console's one-shot test
(`POST /api/demo/fail-next`) arms the next simulated payout to fail once; it is refused
with `409 not_simulated` on the real Fiber rail, where the next payment is real money.

**The rail boundary.** `PaymentRail` is one interface with two implementations:
`SimulatedRail` (default) and `FnnRail`, which speaks fnn's JSON-RPC. Nothing outside
`src/lib/rail.ts` knows what a channel is. `FnnRail` has settled real payments on
funded CKB testnet channels: three fnn v0.10.1 nodes, two 600 CKB channels, a direct
2.500.000 shannon keysend (hash `0x25c3cc00...20949b2f`, fee `0x0`, 144 ms) and a
routed 2.500.000 shannon keysend from A to C through B (hash
`0x7f3a8789...ccb3121196`, fee `0x0`, 455 ms). A has no channel to C; B forwarded the
full amount and ended net zero. The forwarder's fee was set to zero for this run; at
the default 0.1 percent the sender pays 2.500 shannons, never the worker. Every channel
balance moved by exactly the amount paid. The run, the screenshots and the limits of the proof are in
[`fiber-proof.md`](fiber-proof.md). Two things about the protocol are not in the
reference and cost us real time (the `params: { params: {...} }` envelope and
hex-encoded integers), so they are written down in `docs/fiber-node.md`. The float
top-up is deliberately not part of the proof: with no employer-side node to pay an
invoice, `FnnRail.deposit` refuses rather than crediting money nobody sent.

**Deployment.** A single Node process with a SQLite file, or a serverless host where the
file lands in a per-instance temporary directory. `GET /api/health` reports which one is
in use (`database: "file" | "temporary" | "memory"`), so the demo shop being fresh on a
serverless host is stated rather than mysterious. The demo needs no external service to
boot.

---

## 8. What is real, and what is not

We would rather be believed than impressive. Every screen that moves money carries a
**SIMULATED RAIL** badge; it turns into **FIBER TESTNET** when `CAIR_RAIL=fnn`.

**Real, in this build and covered by tests**

- Per-second accrual, shared by screen and server
- Double-entry ledger with a live invariant check, including "no worker paid more than
  earned" and "every settled payout has a rail reference"
- Balance checks and reservation in one `BEGIN IMMEDIATE` transaction before the rail
  call; reversal on refusal, demonstrable in the hosted owner console with a one-shot
  simulated failure and a successful retry
- Idempotent payouts and top-ups, proven by a concurrent double-tap test and by a
  cross-connection reservation test
- Unknown-outcome handling: a timed-out keysend keeps its hash and reservation and is
  settled or reversed only after `get_payment` says what happened; covered by tests
  against a stub fnn node (not yet exercised by a live timeout)
- Available balance that includes work already done on a closed-but-unsettled shift
- The `PaymentRail` interface and both adapters, including an fnn JSON-RPC client that
  has settled real keysends on funded v0.10.1 testnet channels: direct
  `0x25c3cc00...20949b2f` (fee `0x0`, 144 ms) and routed A -> B -> C
  `0x7f3a8789...ccb3121196` (fee `0x0`, 455 ms), with every channel balance moving by
  exactly the amount paid (see `docs/fiber-proof.md`). The refactored adapter was run
  again on the same channels on 16 December 2026: hash `0x26e6f2c8...fd320fb2`,
  `Success`, fee `0x0`, 200 ms, A-B channel moved 2.500.000 shannons (section 10). The
  payout method's happy path is also covered by tests against a stub node.

**Simulated, and labelled in the product**

- Fiat cash-out to a bank or e-wallet (needs a licensed disbursement partner)
- The employer's bank top-up (the demo starts from a seeded float; on the fnn rail a
  top-up refuses rather than credit an invoice nobody paid)
- KYC / identity (out of scope for the demo)
- A worker-hosted browser Fiber node (COOP/COEP headers are scoped to the worker and
  owner pages as groundwork; the node and its adapter are not shipped)
- The weekly receipt anchored on CKB L1
- **Mainnet and independent operators.** The real payments run on three local testnet
  nodes we operate. The routed payment proves forwarding across two channels, not
  pathfinding across a public graph of independent nodes or liquidity at scale. The
  hosted demo runs `SimulatedRail` because no Fiber node is reachable from the host,
  and the badge says so. The hackathon provides no shared public LSP, and this build
  does not assume one: the real run is the nodes we started ourselves.

---

## 9. Roadmap

**Next 30 days.** Move the real rail from a local proof to the hosted product: a
long-running fnn node with a public endpoint, and replace our forwarder with
independent peers, so the route is not three processes on one laptop. Shift
verification by QR at the shop. A disbursement partner for fiat cash-out so the
worker's last step is not "find an agent".

**Next 90 days.** Worker-hosted browser node, so a worker holds their own keys by
default. Timesheet and payroll import for shops that already use a simple tool. Indonesian
copy and an Android PWA build for phones that are three years old.

**Next 12 months.** The flywheel. If the merchants a worker already visits accept Fiber,
the worker stops cashing out entirely: payroll flows in, spending flows out, and the float
becomes a closed local loop. That is the version where the fee does not just get cheaper.
It disappears from the worker's life, and the float in a 10-person laundry becomes working
capital for the neighbourhood.

---

## 10. Team

Solo build. One person, the repo owner
([@topmember-build](https://github.com/topmember-build)), did the product, the design
and the engineering: the ledger and accrual model, both rail adapters, the API, the UI,
the test suite and the testnet proof. No teammates, contractors or agencies are claimed.

---

## 11. AI allowance

Cair was built with AI assistance, and we want to be precise about it rather than coy.

- **Written with AI**: the implementation (schema, ledger, accrual, rail adapters,
  route handlers, UI), the test suite, this document, and the research that led to the
  market position.
- **Decided by the human**: the problem, the segment, the float model, the pricing, the
  choice to make it settlement rather than credit, and every claim in section 8 about
  what is and is not real.
- **Not AI-generated**: no real payment was faked. The real testnet run is recorded in
  `docs/fiber-proof.md`; the hosted demo uses the simulated rail and announces it in the
  UI and in the README.

**Allowance claimed: none.** We are not claiming the $20 AI tooling allowance and have no
receipts to attach. The disclosure above is for transparency.

---

## Appendix: verifying it in sixty seconds

Node 24 or newer. The commands below were run from a fresh clone of `main` on
16 December 2026 (Node v26.13.0); install, tests, build and the smoke script all pass.

```bash
npm install
npm test                 # 44 tests: accrual, ledger, idempotency, reservation, reconciliation, stub fnn
npm run build            # production build
npm run dev              # http://localhost:3000
node scripts/smoke.mjs   # in a second terminal; end-to-end, prints PASS/FAIL
npm run rail:check       # real node identity, channels and peers, if one is running
```

The smoke script proves the four properties that are easy to claim and hard to get right:
a double tap pays once, an over-withdrawal is refused, a shift settles exactly once, and
the books balance afterwards.
