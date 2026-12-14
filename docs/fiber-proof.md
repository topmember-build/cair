# Proof: a real Fiber keysend from Cair

On 14 December 2026 Cair paid a worker over a real Fiber channel on CKB testnet.
This page is the run record: nodes, channel, payment, balances, and the parts this
does **not** prove. Nothing here is a mock-up.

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

The two screenshots in `docs/proof/` are from the running app on this channel:
`worker-receipt.png` is the worker's receipt, `employer-console.png` is the owner's
cash-flow feed with the same hash.

## 1. The two nodes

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

## 4. What this proves

- `FnnRail` encodes a keysend payload that a real fnn v0.10.1 node accepts.
- A payment with no invoice settles to the worker's pubkey and returns a real
  payment hash, which Cair stores as `txRef` and shows on both screens.
- The channel balances moved by exactly 2.500.000 shannons, and the node charged
  zero fee for the payment.
- The whole product path ran on the real rail: HTTP request -> SQLite reservation
  -> `PaymentRail` -> fnn -> channel -> `get_payment` -> paid row with latency.
- The accounting invariants still hold while the rail is real: the float equals
  top-ups minus payouts and no payment is left in flight.

## 5. What this does not prove

- **It is one hop.** Two nodes on one machine, one direct channel. Multi-hop
  routing, pathfinding, public channel gossip and liquidity on a third node are
  not exercised.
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
- **The worker node is not in a browser.** B is a local fnn process. A
  browser-hosted node with COOP/COEP headers is shipped as a boundary, not as a
  working wallet.
- **One payment is not a throughput test.** No concurrency, no sustained load,
  no channel exhaustion, no force-close or recovery drill.

## 6. Reproduce it

Prerequisites: two fnn data directories, each with its own `ckb/key`; both nodes
funded from the testnet faucet; and a testnet RPC both nodes can reach.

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

## 7. Evidence files

- [`proof/worker-receipt.png`](proof/worker-receipt.png): the receipt in the
  worker wallet: Rp 25.000, 0,14 detik, hash `0x25c3cc...`, **FIBER TESTNET / 1
  CHANNEL** badge.
- [`proof/employer-console.png`](proof/employer-console.png): the owner console
  showing the same payment, 144 ms, hash `0x25c3cc00...`, network fee Rp 0.
- [`proof/payment.json`](proof/payment.json): the `get_payment` result, payout
  row, health check and the channel balances before and after.
- [`proof/channel.json`](proof/channel.json): both nodes' `list_channels` records
  for the funding outpoint above.

Protocol quirks that cost real time (the `params: { params: { ... } }` envelope,
hex integers, `outpoint` as a string, the 100 CKB reserve) are written down in
[`fiber-node.md`](fiber-node.md).
