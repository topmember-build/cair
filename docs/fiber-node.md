# Running a real Fiber node against Cair

This is the runbook we actually used, written down so a judge (or the next
person) can repeat it. Everything below was verified on Windows against
**fnn v0.10.1**, testnet, on 13-14 December 2026.

## 1. Get the binary

Prebuilt binaries are published on the release page, including Windows:

```bash
curl -L -o fnn.tar.gz \
  https://github.com/nervosnetwork/fiber/releases/download/v0.10.1/fnn_v0.10.1-x86_64-windows.tar.gz
tar -xzf fnn.tar.gz      # fnn.exe, fnn-cli.exe, config/testnet/config.yml
```

## 2. Give it a key and a data directory

```bash
mkdir -p .fnn-node/ckb
cp config/testnet/config.yml .fnn-node/config.yml
# 32 random bytes as hex: this is the node wallet's private key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" > .fnn-node/ckb/key
```

Then start it. The node listens for peers on 8228 and for JSON-RPC on 8227,
and connects to the testnet bootnodes from the config.

```bash
FIBER_SECRET_KEY_PASSWORD='choose-a-password' RUST_LOG=info \
  ./fnn.exe -c .fnn-node/config.yml -d .fnn-node
```

## 3. Check it is alive

```bash
npm run rail:check
```

Expected output on a fresh node (this is the real one from our run, before the
channel existed):

```
  node_info      OK {"version":"0.10.1","pubkey":"029db965...","channel_count":"0x0"}
  udt assets     OK RUSD
  list_channels  OK {"channels":[]}
  list_peers     OK {"peers":[]}
```

## What we learned the hard way

Three things that are not obvious from the RPC reference, and that would have
cost hours of guessing. All three are encoded in `src/lib/rail.ts`.

1. **The envelope is one level deeper than JSON-RPC.** fnn takes named
   parameters as `params: { params: { ...fields } }`. A flat object fails with
   `missing field 'params'`. This is true for `send_payment`, `new_invoice` and
   `list_channels`, and harmless for `node_info`.

2. **Every `u128`/`u64` is a hex string.** `amount: 10000` is rejected with
   *"uint hex string does not start with 0x"*. It must be `"0x2710"`. That
   includes `timeout` and invoice `expiry`.

3. **`send_payment` returns while the payment is still `Inflight`.** The result
   is a session, not a settlement. `FnnRail.payout` polls `get_payment` until
   the status leaves `Inflight`, because telling a worker the money arrived
   before it did is worse than a 200 ms wait.

4. **The invoice's payment hash is two levels down**: `invoice.data.payment_hash`,
   not `invoice.payment_hash`. And paying your own node is refused before
   routing, which will fool you into thinking your payload is wrong. Use a
   different peer to test.

We also learned something useful about assets: the shipped testnet config
whitelists **RUSD**, a USD stablecoin UDT, with its type script included.
`FNN_ASSET=RUSD` selects that script as the asset the node sends. This build does
no FX conversion: the ledger integer is sent as the asset's smallest unit
(1 sen = 1 unit), so a rupiah wage in RUSD would need a rate source and rounding
policy before it is a unit of account. Nothing here claims that conversion.

## Open the channel

Once both nodes have testnet CKB, one script does the connect, the open and the wait:

```bash
node scripts/fiber-open-channel.mjs
# FNN_CHANNEL_CKB=500 FNN_PEER_ADDR=/ip4/127.0.0.1/tcp/8238/p2p/<peer id>
```

The peer must fund its own side: fnn auto-accepts with 100 CKB
(`auto_accept_channel_ckb_funding_amount`), and 100 CKB per side is reserved inside
the funding cell for the shutdown output and fee. A 500 CKB open produces a 600 CKB
funding output and 400 CKB of spendable balance on the opener.

For the routed run, the same script opens B -> C with the opener's RPC moved to B and
a public channel:

```bash
FNN_RPC_URL=http://127.0.0.1:8237 \
FNN_PEER_RPC_URL=http://127.0.0.1:8247 \
FNN_PEER_P2P_PORT=8248 \
FNN_CHANNEL_CKB=500 \
FNN_CHANNEL_PUBLIC=1 \
node scripts/fiber-open-channel.mjs
```

C had its own key, its own faucet funding, and only one channel (to B), so the payment
from A had to be forwarded.

If the open is submitted before the peer has CKB, fnn is explicit:

```
Failed to build CKB tx: balance capacity error: 'capacity not enough: need more capacity, value=100.0'
```

The other failure we hit was the public testnet RPC dropping a response during the
funding lookup (`http error: 'error decoding response body'`). The next attempt went
through, but the endpoint stayed intermittent; for repeatable runs point `ckb.rpc_url`
at a testnet CKB node you control.

## What is verified, and what is not

| Claim | Status |
| --- | --- |
| fnn v0.10.1 starts on testnet and answers JSON-RPC | **verified** |
| `node_info`, `list_peers`, `list_channels` shapes | **verified** |
| `new_invoice` creates a real testnet invoice (CKB and RUSD) | **verified** |
| Invoice-based float top-up in the product | **not in this build**: `FnnRail.deposit` refuses, because there is no employer-side node to pay the invoice |
| `send_payment` payload is accepted by the node | **verified** |
| A funded channel and an actual keysend | **verified 2026-12-14**: 600 CKB funding output, `ChannelReady`, 2.500.000 shannon keysend, fee `0x0`. See [`fiber-proof.md`](fiber-proof.md) |
| A routed keysend with no direct channel | **verified 2026-12-14**: A -> B -> C, B forwarded 2.500.000 shannons and ended net zero, fee `0x0`. See section 4 of [`fiber-proof.md`](fiber-proof.md) |

The channel was opened with testnet CKB from the Nervos faucet. The website is the
usual way in; the claim API also accepted a direct POST:

```bash
curl -s https://faucet-api.nervos.org/claim_events \
  -H 'content-type: application/json' \
  -d '{"claim_event":{"address_hash":"ckt1...","amount":"10000"}}'
```

All three nodes received 10.000 CKB (claims 709665, 709669 and 709670) and confirmed
on chain.

The product still runs on `SimulatedRail` by default and says so on every screen.
`CAIR_RAIL=fnn` shows **FIBER TESTNET / n CHANNELS** when a channel is ready,
**FIBER / NO CHANNEL** when the node is reachable but unfunded, and
**FIBER UNREACHABLE** when it is not. None of those states pretend a payment happened.

## Reproducing the run

```bash
# both nodes already peered and funded, channel ready
CAIR_RAIL=fnn \
FNN_RPC_URL=http://127.0.0.1:8227 \
CAIR_DEMO_PUBKEY=<peer node pubkey> \
CAIR_DB=.data/fnn-proof.db \
npm run dev

curl -s -X POST http://127.0.0.1:3000/api/demo/reset \
  -H 'content-type: application/json' -d '{}'
curl -s -X POST http://127.0.0.1:3000/api/worker/w_rina/payout \
  -H 'content-type: application/json' \
  -d '{"amountSen":2500000,"idempotencyKey":"proof-1"}'
```

`FnnRail` maps `amountSen` to shannons 1:1, so Rp 25.000 became 0.025 CKB in this
run. That is a demo mapping, not an exchange rate. The full evidence, including the
payment hashes and every channel balance, is in [`fiber-proof.md`](fiber-proof.md).
