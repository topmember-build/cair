#!/usr/bin/env node
/**
 * Opens one real Fiber testnet channel between two local fnn nodes, then waits
 * until both sides report ChannelReady. This is the step that needs testnet
 * CKB in the funding node's wallet.
 *
 *   node scripts/fiber-open-channel.mjs
 *
 * Env:
 *   FNN_RPC_URL        funding node JSON-RPC   (default http://127.0.0.1:8227)
 *   FNN_PEER_RPC_URL   peer node JSON-RPC      (default http://127.0.0.1:8237)
 *   FNN_CHANNEL_CKB    channel capacity in CKB (default 500)
 *   FNN_PEER_FUNDING_CKB peer's own contribution if it needs an explicit accept (default 100)
 *   FNN_PEER_ADDR      peer multiaddr          (default built from pubkey + 8238)
 *   FNN_CHANNEL_PUBLIC set to 1 to open a public (announced) channel
 *
 * It is idempotent: if a channel to the peer already exists it reuses it, and if
 * the peer has not auto-accepted yet it accepts on the peer's behalf.
 */
import { createHash } from "node:crypto";

const A = process.env.FNN_RPC_URL ?? "http://127.0.0.1:8227";
const B = process.env.FNN_PEER_RPC_URL ?? "http://127.0.0.1:8237";
const CKB = Number(process.env.FNN_CHANNEL_CKB ?? "500");
const P2P_PORT = Number(process.env.FNN_PEER_P2P_PORT ?? "8238");
const PUBLIC = process.env.FNN_CHANNEL_PUBLIC === "1" || process.env.FNN_CHANNEL_PUBLIC === "true";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58(bytes) {
  let n = 0n;
  for (const b of bytes) n = n * 256n + BigInt(b);
  let out = "";
  while (n > 0n) {
    out = ALPHABET[Number(n % 58n)] + out;
    n /= 58n;
  }
  return out;
}

/** libp2p peer id = base58(sha256 multihash of the compressed secp256k1 pubkey). */
function peerId(pubkeyHex) {
  const pubkey = Buffer.from(pubkeyHex.replace(/^0x/, ""), "hex");
  if (pubkey.length !== 33) throw new Error(`not a 33-byte pubkey: ${pubkeyHex}`);
  const digest = createHash("sha256").update(pubkey).digest();
  return base58(Uint8Array.from([0x12, 0x20, ...digest]));
}

const hex = (n) => `0x${BigInt(Math.trunc(n)).toString(16)}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(url, method, params = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params: { params } }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await res.json();
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}

function findChannel(list, pubkey) {
  return (list?.channels ?? []).find((c) => c.pubkey?.toLowerCase() === pubkey.toLowerCase()) ?? null;
}

function describe(channel) {
  const out = channel.channel_outpoint
    ? `outpoint ${channel.channel_outpoint}`
    : "no funding outpoint yet";
  return `${channel.state} ${out} local ${BigInt(channel.local_balance ?? 0)} remote ${BigInt(channel.remote_balance ?? 0)}`;
}

async function main() {
  console.log(`funding node: ${A}`);
  const a = await call(A, "node_info");
  const b = await call(B, "node_info");
  console.log(`  A ${a.pubkey}  peers ${a.peers_count ?? "?"}  channels ${a.channel_count ?? "?"}`);
  console.log(`  B ${b.pubkey}  peers ${b.peers_count ?? "?"}  channels ${b.channel_count ?? "?"}`);

  const addr = process.env.FNN_PEER_ADDR ?? `/ip4/127.0.0.1/tcp/${P2P_PORT}/p2p/${peerId(b.pubkey)}`;
  const peers = await call(A, "list_peers");
  const connected = (peers.peers ?? []).some((p) => p.pubkey?.toLowerCase() === b.pubkey.toLowerCase());
  if (!connected) {
    console.log(`  connecting A -> ${addr}`);
    await call(A, "connect_peer", { address: addr, save: true });
    await sleep(1000);
  } else {
    console.log(`  already connected: ${addr}`);
  }

  let channel = findChannel(await call(A, "list_channels", { include_closed: false }), b.pubkey);
  if (!channel) {
    const amount = hex(CKB * 1e8);
    console.log(`  opening channel: ${CKB} CKB (${amount} shannons), ${PUBLIC ? "public" : "private"}`);
    const opened = await call(A, "open_channel", { pubkey: b.pubkey, funding_amount: amount, public: PUBLIC });
    console.log(`  temporary_channel_id ${opened.temporary_channel_id}`);
  } else {
    console.log(`  reusing channel: ${describe(channel)}`);
  }

  const deadline = Date.now() + 6 * 60_000;
  let lastA = "";
  let lastB = "";
  while (Date.now() < deadline) {
    channel = findChannel(await call(A, "list_channels", { include_closed: false }), b.pubkey);
    const peerChannel = findChannel(await call(B, "list_channels", { include_closed: false }), a.pubkey);

    const lineA = channel ? describe(channel) : "no channel";
    const lineB = peerChannel ? describe(peerChannel) : "no channel";
    if (lineA !== lastA || lineB !== lastB) {
      console.log(`  A: ${lineA}`);
      console.log(`  B: ${lineB}`);
      lastA = lineA;
      lastB = lineB;
    }

    // A pending channel that the peer has not auto-accepted needs one call.
    if (channel?.state === "NegotiatingFunding" && !channel.is_acceptor) {
      try {
        const peerFunding = hex(Number(process.env.FNN_PEER_FUNDING_CKB ?? "100") * 1e8);
        await call(B, "accept_channel", {
          temporary_channel_id: channel.channel_id,
          funding_amount: peerFunding,
        });
        console.log(`  peer accepted the channel with ${peerFunding} shannons`);
      } catch {
        // Already accepted, or still communicating; the loop will retry.
      }
    }

    if (channel?.state === "ChannelReady" && peerChannel?.state === "ChannelReady") {
      console.log("\n=== ChannelReady");
      console.log(JSON.stringify(
        {
          channel_id: channel.channel_id,
          outpoint: channel.channel_outpoint,
          state: channel.state,
          is_public: channel.is_public,
          is_one_way: channel.is_one_way,
          local_balance: channel.local_balance,
          remote_balance: channel.remote_balance,
          peer: channel.pubkey,
        },
        null,
        2,
      ));
      return;
    }
    await sleep(3000);
  }
  throw new Error("channel did not reach ChannelReady within 6 minutes");
}

main().catch((error) => {
  console.error(`\nFAILED: ${error.message}`);
  process.exit(1);
});
