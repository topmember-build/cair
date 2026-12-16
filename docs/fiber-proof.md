# Proof: a real Fiber keysend from Cair

On 14 December 2026 Cair paid a worker over real Fiber channels on CKB testnet,
twice. The first payment went over one direct channel. The second went from A to a
third node C through B, because A had no channel to C. This page is the run record
for both: nodes, channels, payments, balances, and the parts this does **not** prove.
Nothing here is a mock-up.

| | |
| --- | --- |
| Date | 2026-12-14 |
| Node software | fnn v0.10.1, commit `d9b6bbd` (2026-11-14) |
| Chain | CKB testnet, chain hash `0x10639e0895502b5688a6be8cf69460d76541bfa4821629d86d62ba0aae3f9606` |
| Channel | `0xbab81cbd1a1d6e414a402184dd716d0fbc8f887aec8377d1b78a7b1d35f19144` |
| Funding outpoint | `0x3f4699ae5d8a936693085e32b1683dfc4533454b9eb1b3b4cba6750930b60ab200000000` |
| Channel state | `ChannelReady` on both nodes |
| Payment | 2.500.000 shannons, keysend, no invoice |
| Payment hash | `0x25c3cc00f67e71af3f7a690227aa43240e2cdc0cb80c2333721d2e3820949b2f` |
| Result | `Success`, fee `0x0`, 45 ms inside the node |
| App latency | 144 ms, recorded by Cair on the payout row |
| Routed run | section 4: A -> B -> C, hash `0x7f3a8789...ccb3121196`, fee `0x0`, 455 ms |

The two screenshots in `docs/proof/` are from the running app on this channel:
`worker-receipt.png` is the worker wallet after the payment, with the Rp 25.000 history
row and the same hash prefix; `employer-console.png` is the owner's cash-flow feed
with the full hash.

## 1. The two nodes (direct run)

Both nodes are local processes. A is the hub (the employer's side in the product);
B stands in for the worker's own node.

| | Node A (hub) | Node B (worker) |
| --- | --- | --- |
| Pubkey | `029db965c4aed581685156ae9daa2f92a14719114c04acf05c32d1a49b9da0bea0` | `024bd7208406f222c8e7c9c747eafb3e826d8f35fab343e4085af9355accb05563` |
| JSON-RPC | `http://127.0.0.1:8227` | `http://127.0.0.1:8237` |
| P2P | 8228 | 8238 |
| Multiaddr | - | `/ip4/127.0.0.1/tcp/8238/p2p/Qmbm1AkX4b7JpFeXPQmuVukzrxKSC87Zr1E1EFc1AD8LL5` |
| Testnet address | `ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsqvmh5t8sytd0zzvk3ln3pje5ar4d8frercy6k8cy` | `ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsq2wrrfy2wyj0csgm024qmuxz0jel0fwp6qvzkxxm` |
| Faucet funding | 10.000 CKB, claim 709665 | 10.000 CKB, claim 709669 |

Both addresses were derived from the nodes' funding lock scripts
(`default_funding_lock_script` in `node_info`), not typed in by hand, and checked
with `@ckb-ccc/core` against the same lock script before claiming.

The public faucet API accepted a direct claim:

```bash
curl -s https://faucet-api.nervos.org/claim_events \
  -H 'content-type: application/json' \
  -d '{"claim_event":{"address_hash":"ckt1...","amount":"10000"}}'
```

The website is the usual way in; the claim API also accepted a direct POST, and
that is what we used. Both claims confirmed on chain.

## 2. The channel

A opened a **500 CKB** channel to B, private, with `open_channel`. B auto-accepted
with the default **100 CKB** contribution (`auto_accept_channel_ckb_funding_amount`
is `0x2540be400`, 100 CKB). The funding transaction is
`0x3f4699ae5d8a936693085e32b1683dfc4533454b9eb1b3b4cba6750930b60ab2`; output 0
holds **600 CKB**, which is the two contributions.

fnn reserves 100 CKB on each side for the shutdown cell and its fee
(`reserved_capacity` = 99 CKB occupied + 1 CKB fee). That 200 CKB stays in the
funding cell and is not spendable over the channel. What the channel can actually
move at open:

| Side | Contributed | Reserved | Spendable at `ChannelReady` |
| --- | --- | --- | --- |
| A | 500 CKB | 100 CKB | 400 CKB = 40.000.000.000 shannons |
| B | 100 CKB | 100 CKB | 0 |
| Funding cell | 600 CKB | 200 CKB | 400 CKB, all on A's side |

This explains the first failed attempt: B had no CKB, and the acceptor of a
channel still has to fund its own 100 CKB reserve. fnn reported it plainly:

```
Failed to build CKB tx: balance capacity error: 'capacity not enough:
need more capacity, value=100.0'
```

A second failure in that attempt was the public testnet RPC timing out during the
funding lookup (`http error: 'error decoding response body'`). Retrying after B was
funded moved the channel to `ChannelReady`; the config still points at the same
intermittent public endpoint, so a repeatable run should use a CKB testnet node you
control.

## 3. The payments

There are two payments in this session. The first was a small smoke test of the
whole path; the second is the one in the screenshots.

| | Smoke test | Demo payment |
| --- | --- | --- |
| App amount | 10.000 sen (Rp 100) | 2.500.000 sen (Rp 25.000) |
| Shannons | 10.000 | 2.500.000 |
| Payment hash | `0x0f7a458438aab7d9a184859c3ee7af1dbe1e6594ad71eead15a65ca6f0a45539` | `0x25c3cc00f67e71af3f7a690227aa43240e2cdc0cb80c2333721d2e3820949b2f` |
| Node status | `Success` | `Success` |
| Node fee | `0x0` | `0x0` |
| App latency | 149 ms | 144 ms |

Channel balances moved by exactly the paid amount on both sides:

| Moment | A `local_balance` | B `local_balance` |
| --- | --- | --- |
| `ChannelReady` | 40.000.000.000 | 0 |
| after smoke test | 39.999.990.000 | 10.000 |
| after demo payment | 39.997.490.000 | 2.510.000 |

No invoice was created. Cair called `send_payment` with `target_pubkey`,
`amount` and `keysend: true`, exactly as `FnnRail` does in
`src/lib/rail.ts`. The node answered with a session in `Inflight`; Cair polled
`get_payment` until the status left `Inflight` and then wrote the receipt. The
node's own timestamps for the demo payment are 45 ms apart; the extra time in the
app is the ledger write and the poll interval.

The full payout row as the app stored it:

```json
{
  "id": "1c4a9349-8e1e-498d-9f83-422711d51168",
  "workerId": "w_rina",
  "employerId": "emp_sari",
  "amountSen": 2500000,
  "kind": "manual",
  "status": "paid",
  "txRef": "0x25c3cc00f67e71af3f7a690227aa43240e2cdc0cb80c2333721d2e3820949b2f",
  "latencyMs": 144,
  "error": null,
  "createdAt": 1797231785198
}
```

`GET /api/health` after the payment still reported the books balanced, with zero
payments stuck in flight:

```json
{
  "ok": true,
  "checks": [
    { "name": "float = top-ups - payouts (Bu Sari Laundry)", "ok": true },
    { "name": "float is not negative (Bu Sari Laundry)", "ok": true },
    { "name": "no payment stuck in flight", "ok": true }
  ],
  "rail": {
    "kind": "fnn",
    "reachable": true,
    "nodeId": "029db965c4aed581685156ae9daa2f92a14719114c04acf05c32d1a49b9da0bea0",
    "channelCount": 1
  }
}
```

## 4. A third node and a routed payment

The direct run proves keysend, but it has no intermediate node, so it cannot prove
Fiber forwarding. On the same day we added a third fnn v0.10.1 process, C, funded it
from the same faucet, and opened a second 600 CKB channel from B to C. A has no
channel to C. When Cair then paid C, the money had to pass through B.

| | Node C (worker for the routed run) |
| --- | --- |
| Pubkey | `03b2cf14cb6d799859220a9819af6dfc988f436ce4dc6cb5116f4c7d04ed01ca36` |
| JSON-RPC | `http://127.0.0.1:8247` |
| P2P | 8248, `/ip4/127.0.0.1/tcp/8248/p2p/QmcdGvTwCCFAF7rPeVu9biAYzqrKqgEcHijaHR1NJoQeTS` |
| Testnet address | `ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsqfm8y343snfz2da5zu876j02ezghw245qsrl6fsg` |
| Faucet funding | 10.000 CKB, claim 709670 |
| Channel to B | `0x4d2e4b87a1ed11acaaf053000a5bffa598b5c412112e5254eb66be8f70406057` |
| Funding outpoint | `0x059a9dedf41c0adb35285b051fc3c6f7b4f02eae4fdb0235988daaa64c30eb0100000000` |
| Channel state | `ChannelReady` on both nodes, public |
| Capacity | 600 CKB: B funded 500, C auto-accepted 100 as its reserve |

The topology at the run:

```
A --600 CKB private-- B --600 CKB public-- C
```

A's only channel is A-B. C's only channel is B-C. There is no A-C channel, so a
payment from A to C can only settle by B forwarding it. This is the structural
argument; the balances below are the numeric one.

The app call was the same endpoint as the direct run, with `CAIR_DEMO_PUBKEY` set to
C and the API talking to A:

| | Routed demo payment |
| --- | --- |
| App amount | 2.500.000 sen (Rp 25.000) |
| Shannons | 2.500.000 |
| Payment hash | `0x7f3a87894a10e82fbb3e9456bc159605e6517b2ab25375eebcb941ccb3121196` |
| Node status | `Success` |
| Node fee | `0x0` |
| Node timestamps | `0x1a273800e27` -> `0x1a273800f57`, 304 ms |
| App latency | 455 ms, recorded by Cair on the payout row |
| Health after | books balanced, 0 payments in flight |

Balances before and after, in shannons:

| Balance | Before | After | Delta |
| --- | --- | --- | --- |
| A on A-B | 39.997.490.000 | 39.994.990.000 | -2.500.000 |
| B on A-B | 2.510.000 | 5.010.000 | +2.500.000 |
| B on B-C | 40.000.000.000 | 39.997.500.000 | -2.500.000 |
| C on B-C | 0 | 2.500.000 | +2.500.000 |
| B net | | | 0 |

B received 2.500.000 on its channel with A and sent 2.500.000 on its channel with C.
C received the full payout. Nothing was left behind at the forwarder.

**The forwarding fee.** fnn's default fee on a channel is `0x3e8`, which is 0.1
percent of the forwarded amount (`tlc_fee_proportional_millionths`). On this run we
set B's fee on B-C to `0x0` with `update_channel` before paying, so the 1:1 demo
mapping keeps the float ledger and the channel balances moving by the same integer.
At the default, B would have charged the sender 2.500 shannons (Rp 25 at the demo
mapping). That is the employer's cost in production, covered by the 0.5 percent
product fee; it is never a deduction from the worker.

The screenshots are `proof/multihop-worker.jpg` (receipt, 0,46 detik, same hash,
**FIBER TESTNET / 1 CHANNEL**) and `proof/multihop-employer.jpg` (owner feed, 455 ms,
same hash). Raw values are in `proof/multihop.json`.

## 5. What this proves

- `FnnRail` encodes a keysend payload that a real fnn v0.10.1 node accepts.
- A payment with no invoice settles to the worker's pubkey and returns a real
  payment hash, which Cair stores as `txRef` and shows on both screens.
- The direct channel balances moved by exactly 2.500.000 shannons, and the node
  charged zero fee for the payment.
- The routed payment settled with no direct channel between payer and payee: A -> B
  -> C, with B forwarding the full amount and ending at a net zero change.
- The whole product path ran on the real rail: HTTP request -> SQLite reservation
  -> `PaymentRail` -> fnn -> channel -> `get_payment` -> paid row with latency.
- The accounting invariants still hold while the rail is real: the float equals
  top-ups minus payouts and no payment is left in flight.

## 6. What this does not prove

- **The routed run is still all ours, on one machine.** Three local fnn processes,
  one operator, two channels. It proves forwarding and balance movement; it does not
  prove pathfinding across a public graph of independent nodes, channel announcement
  to strangers, or liquidity at scale.
- **The routed run set the forwarding fee to zero.** The default 0.1 percent
  forwarding fee was not charged (section 4). The zero on the worker receipt is
  structural: the wage is never reduced. It is not a claim that routing is free for
  the sender.
- **It is testnet.** No mainnet, no real money, no fiat cash-out.
- **The amount mapping is 1:1 for the demo.** `FnnRail` sends `amountSen` as
  shannons, so Rp 25.000 became 0.025 CKB. That is a demo mapping, not an
  exchange rate and not a claim that one sen is worth one shannon.
- **The float top-up is not part of this run.** Cair paid from the seeded float.
  `FnnRail.deposit` refuses a top-up because there is no employer-side node to pay the
  invoice; creating an invoice is not receiving money.
- **The hosted demo is still simulated.** `https://use-cair.vercel.app` has no
  Fiber node behind it and shows the **SIMULATED RAIL** badge. This proof was run
  locally with `CAIR_RAIL=fnn`.
- **The worker node is not in a browser.** B and C are local fnn processes. The
  COOP/COEP headers are scoped to the wallet and owner pages as groundwork for a
  browser-hosted node; no working browser wallet is shipped.
- **One payment is not a throughput test.** No concurrency, no sustained load,
  no channel exhaustion, no force-close or recovery drill.

## 7. Reproduce it

Prerequisites: two fnn data directories for the direct run and a third for the routed
run, each with its own `ckb/key`; all three funded from the testnet faucet; and a
testnet RPC the nodes can reach.

```bash
# terminal 1 and 2: the nodes
FIBER_SECRET_KEY_PASSWORD='...' RUST_LOG=info \
  ./fnn.exe -c .fnn-node/config.yml -d .fnn-node
FIBER_SECRET_KEY_PASSWORD='...' RUST_LOG=info \
  ./fnn.exe -c .fnn-node-b/config.yml -d .fnn-node-b

# peer them and open 500 CKB from A to B; waits for ChannelReady on both sides
node scripts/fiber-open-channel.mjs

# check the channel from the funding node
npm run rail:check

# start Cair against node A and the worker's pubkey
CAIR_RAIL=fnn \
FNN_RPC_URL=http://127.0.0.1:8227 \
CAIR_DEMO_PUBKEY=024bd7208406f222c8e7c9c747eafb3e826d8f35fab343e4085af9355accb05563 \
CAIR_DB=.data/fnn-proof.db \
npm run dev

# reset the demo, then pay Rina Rp 25.000
curl -s -X POST http://127.0.0.1:3000/api/demo/reset -H 'content-type: application/json' -d '{}'
curl -s -X POST http://127.0.0.1:3000/api/worker/w_rina/payout \
  -H 'content-type: application/json' \
  -d '{"amountSen":2500000,"idempotencyKey":"proof-1"}'

# confirm with the node itself
curl -s http://127.0.0.1:8227 -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"get_payment","params":{"params":{"payment_hash":"0x25c3..."}}}'
curl -s http://127.0.0.1:8227 -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"list_channels","params":{"params":{}}}'
```

`CAIR_DEMO_PUBKEY` seeds the demo worker's pubkey with B's node id. It is only
needed for this local run; the hosted demo keeps the default and stays simulated.

The routed run adds C. It uses the same config shape as B with the RPC and P2P ports
changed to 8247 and 8248, funded from the faucet at C's `default_funding_lock_script`
address. Then:

```bash
# terminal 3: node C
FIBER_SECRET_KEY_PASSWORD='...' RUST_LOG=info \
  ./fnn.exe -c .fnn-node-c/config.yml -d .fnn-node-c

# B -> C: 500 CKB from B, C auto-accepts 100, public channel
FNN_RPC_URL=http://127.0.0.1:8237 \
FNN_PEER_RPC_URL=http://127.0.0.1:8247 \
FNN_PEER_P2P_PORT=8248 \
FNN_CHANNEL_CKB=500 \
FNN_CHANNEL_PUBLIC=1 \
node scripts/fiber-open-channel.mjs

# optional: zero B's forwarding fee on B-C, as in section 4
curl -s http://127.0.0.1:8237 -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"update_channel","params":{"params":{"channel_id":"0x4d2e4b87a1ed11acaaf053000a5bffa598b5c412112e5254eb66be8f70406057","tlc_fee_proportional_millionths":"0x0"}}}'

# restart Cair with C as the worker, then reset and pay as above
CAIR_RAIL=fnn \
FNN_RPC_URL=http://127.0.0.1:8227 \
CAIR_DEMO_PUBKEY=03b2cf14cb6d799859220a9819af6dfc988f436ce4dc6cb5116f4c7d04ed01ca36 \
CAIR_DB=.data/fnn-multihop.db \
npm run dev
```

`get_payment` on A returns the same hash the app stored. `list_channels` on A, B and C
shows the four balance moves in the table above; B's two channels move in opposite
directions by the same amount.

## 8. The video take

The 1:44.9 cut is a third run, recorded on 2026-12-14 from a local build of the app
against the same node A and the same A-B channel. It paid the worker **Rp 10.000**
(1,000,000 shannons) as a keysend:

| | Video take |
| --- | --- |
| Payment hash | `0xd85bf1f2281fce2ca45b8588f2403bd8f4db4e18026bd23125eb43a6c335156f` |
| Receipt | Rp 10.000, 0,38 detik, fee Rp 0, **FIBER TESTNET / 1 CHANNEL** |
| Employer feed | 377 ms, same hash, float Rp 1.500.000 -> Rp 1.490.000 |
| Channel at take start | A 39.992.990.000 / B 7.010.000 shannons |
| Channel after (arithmetic) | A 39.991.990.000 / B 8.010.000 shannons |

![The worker wallet at the end of the video take](proof/video-receipt.png)

A frame lifted from the delivered cut, not a fresh screenshot: Rp 10.000 already
received, 0,38 detik, and the history row `0xd85bf1...` for the same payment.

The take's raw values are in [`proof/video-take.json`](proof/video-take.json), with the
node snapshot in `demo-video/assets/rail-check.txt` in the local video folder. The
float was **seeded for the take**, exactly as the employer feed says (`Saldo awal
demo`); the video's three-step card now says "sets the float aside", not "funds over
Fiber". The top-up is still not part of any run.

Peer count is not a stable number: `proof/payment.json` recorded `peer_count: 6` at
07:03, when node A had public bootstrap peers, while the `rail-check` behind the cut
recorded one peer. `channel_count` is 1 in both records, and the payment settled on
that channel. The channel, not the peer count, is the invariant the video claims.

## 9. Evidence files

- [`proof/worker-receipt.png`](proof/worker-receipt.png): the worker wallet after
  the payment: Rp 25.000 history row at 0,14 detik, hash `0x25c3cc...`, **FIBER
  TESTNET / 1 CHANNEL** badge. The video take has its own receipt frame in
  [`proof/video-receipt.png`](proof/video-receipt.png).
- [`proof/employer-console.png`](proof/employer-console.png): the owner console
  showing the same payment, 144 ms, hash `0x25c3cc00...`, network fee Rp 0.
- [`proof/payment.json`](proof/payment.json): the `get_payment` result, payout
  row, health check and the channel balances before and after.
- [`proof/channel.json`](proof/channel.json): both nodes' `list_channels` records
  for the funding outpoint above.
- [`proof/multihop-worker.jpg`](proof/multihop-worker.jpg): the routed run's receipt:
  Rp 25.000, 0,46 detik, hash `0x7f3a8789...`, **FIBER TESTNET / 1 CHANNEL** badge.
- [`proof/multihop-employer.jpg`](proof/multihop-employer.jpg): the owner feed for the
  routed payment, 455 ms, the same hash.
- [`proof/multihop.json`](proof/multihop.json): three nodes, both channels on the
  route, `get_payment`, payout row, health and the four balance moves.
- [`proof/video-take.json`](proof/video-take.json): the take behind the 1:44.9 cut:
  Rp 10.000, 0,38 detik, hash `0xd85b...`, the node snapshot at take start, the
  employer feed at 377 ms and the float move.
- [`proof/video-receipt.png`](proof/video-receipt.png): a frame from that cut: the
  worker wallet with the Rp 10.000 row, `0,38 detik` and hash `0xd85bf1...`.

Fiber payments are off-chain: the payment hash proves a keysend, but it is not a CKB
transaction and has no explorer page. The on-chain anchor is the channel funding
transaction. Check it on a CKB testnet explorer:

- Direct channel funding: `0x3f4699ae5d8a936693085e32b1683dfc4533454b9eb1b3b4cba6750930b60ab2`
  ([pudge explorer](https://pudge.explorer.nervos.org/transaction/0x3f4699ae5d8a936693085e32b1683dfc4533454b9eb1b3b4cba6750930b60ab2))
- Routed B-C funding: `0x4d2e4b87a1ed11acaaf053000a5bffa598b5c412112e5254eb66be8f70406057`
  ([pudge explorer](https://pudge.explorer.nervos.org/transaction/0x4d2e4b87a1ed11acaaf053000a5bffa598b5c412112e5254eb66be8f70406057))

Protocol quirks that cost real time (the `params: { params: { ... } }` envelope,
hex integers, `outpoint` as a string, the 100 CKB reserve) are written down in
[`fiber-node.md`](fiber-node.md).

## 10. Recheck after the reconciliation refactor (2026-12-16)

The unknown-outcome work changed `FnnRail`: timeouts and unreadable polls now raise
`RailUnknownError` instead of a failure, and `lookupPayment` was added. To check the
adapter still settles real payments, the same three node data directories and
channels were started again on 16 December 2026, and a local Cair server was run
against node A (`CAIR_RAIL=fnn`, code at commit `c70cbd8`):

| | Recheck |
| --- | --- |
| Nodes | A, B, C fnn v0.10.1; A-B channel `0xbab81cbd...` `ChannelReady`, 1 channel on A |
| Request | `POST /api/worker/w_rina/payout`, 2.500.000 sen (Rp 25.000), keysend to B's pubkey |
| Payout row | `paid`, hash `0x26e6f2c8b39f851416446694b86c64615eeb3cbf84e9b0694d714c60fd320fb2`, 200 ms; HTTP 200 in 238 ms |
| Node answer | `get_payment`: `Success`, fee `0x0` |
| A-B balances | A 39.991.990.000 -> 39.989.490.000; B side 8.010.000 -> 10.510.000 shannons (-/+ 2.500.000) |
| B-C and C balances | unchanged |
| Health after | `ok: true`; stats paidPayouts 1, paidVolumeSen 2.500.000; no payout in flight |

This is one happy-path keysend on the refactored adapter. It is not a new proof of the
routed path, and no live fnn timeout was forced: the timeout and reconcile branches
are covered by the stub-node tests in `tests/rail.test.ts` and `tests/payout.test.ts`.
