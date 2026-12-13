# Running a real Fiber node against Cair

This is the runbook we actually used, written down so a judge (or the next
person) can repeat it. Everything below was verified on Windows against
**fnn v0.10.1**, testnet, on 13 December 2026.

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

Expected output (this is the real one from our run):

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
whitelists **RUSD**, a USD stablecoin UDT, with its type script included. Wages
should be denominated in it: a dollar unit does not move under a worker's feet
between clock-in and withdrawal. `FNN_ASSET=RUSD` selects it.

## What is verified, and what is not

| Claim | Status |
| --- | --- |
| fnn v0.10.1 starts on testnet and answers JSON-RPC | **verified** |
| `node_info`, `list_peers`, `list_channels` shapes | **verified** |
| `new_invoice` creates a real testnet invoice (CKB and RUSD) | **verified** |
| `send_payment` payload is accepted by the node | **verified**: it fails only on liquidity: *"Insufficient balance: max outbound liquidity 0 is insufficient, required amount: 1000"* |
| A funded channel and an actual keysend | **not yet**: needs testnet CKB |

The last row is the honest gap. Funding requires the testnet faucet, which is a
browser flow with a proof-of-work step; `faucet-api.nervos.org/claim_events`
accepts `{claim_event:{address_hash,amount}}` but returned a server error for
new addresses during our attempt. Opening a channel needs roughly 100-200 CKB
of testnet capacity, and a UDT channel also needs RUSD.

Until then the product runs on `SimulatedRail` and says so on every screen.
`CAIR_RAIL=fnn` will show **FIBER / NO CHANNEL** rather than pretending a
payment went through.

## Next step to close the gap

Two local nodes, one channel, one keysend:

```bash
# node B on different ports
CAIR... # second data dir, rpc 8237, p2p 8238, its own ckb/key

# connect and open from A -> B
fnn-cli peer connect_peer --address "/ip4/127.0.0.1/tcp/8238/p2p/<B peer id>"
fnn-cli channel open_channel --pubkey <B pubkey> --funding-amount 0x2540be400 --public false

# once the channel is ChannelReady
npm run rail:check -- --pay <B pubkey> 1000
CAIR_RAIL=fnn FNN_HUB_PUBKEY=<B pubkey> npm run dev
```

That is the run that would put a real testnet payment in the demo video.
