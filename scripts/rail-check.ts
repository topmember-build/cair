/**
 * Prints what a real Fiber node says about itself, and checks whether this
 * project's payload shapes are accepted by that node.
 *
 *   npm run rail:check                  # node_info + channels + peers
 *   npm run rail:check -- --pay <pubkey> 100000   # dry-run a keysend
 *
 * A dry run is the important one: it sends the exact `send_payment` payload the
 * app would send, with `dry_run: true`, so the node validates our field names
 * and the hex amount encoding without moving money. A "no route" error means
 * the payload was accepted; "Invalid params" means the adapter is wrong.
 */
const rpcUrl = process.env.FNN_RPC_URL ?? "http://127.0.0.1:8227";

type RpcAnswer = { result?: unknown; error?: { code: number; message: string; data?: unknown } };

async function call(method: string, params: Record<string, unknown> = {}): Promise<RpcAnswer> {
  // fnn wraps named parameters one level deeper: params: { params: { ... } }
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { params } }),
    signal: AbortSignal.timeout(20_000),
  });
  return (await res.json()) as RpcAnswer;
}

function hex(value: number): string {
  return `0x${Math.trunc(value).toString(16)}`;
}

function show(label: string, answer: RpcAnswer, keep?: string[]): unknown {
  if (answer.error) {
    console.log(`  ${label.padEnd(14)} ERR ${answer.error.message} ${JSON.stringify(answer.error.data ?? "")}`);
    return null;
  }
  const result = answer.result as Record<string, unknown>;
  const picked = keep
    ? Object.fromEntries(keep.filter((k) => k in result).map((k) => [k, result[k]]))
    : result;
  console.log(`  ${label.padEnd(14)} OK ${JSON.stringify(picked)}`);
  return result;
}

async function main() {
  console.log(`Fiber node: ${rpcUrl}`);
  const info = (await call("node_info")) as RpcAnswer;
  const node = show("node_info", info, [
    "version",
    "pubkey",
    "peers_count",
    "channel_count",
    "pending_channel_count",
  ]) as Record<string, unknown> | null;

  if (node) {
    const udt = (node.udt_cfg_infos as Array<{ name: string; script: unknown }> | undefined) ?? [];
    if (udt.length > 0) {
      console.log(`  udt assets     OK ${udt.map((u) => u.name).join(", ")}`);
    }
  }

  show("list_channels", await call("list_channels", {}));
  show("list_peers", await call("list_peers", {}));

  const payIndex = process.argv.indexOf("--pay");
  if (payIndex > 0) {
    const target = process.argv[payIndex + 1];
    const amount = Number(process.argv[payIndex + 2] ?? "1");
    console.log(`\nDry-run keysend of ${amount} to ${target}`);
    const answer = await call("send_payment", {
      target_pubkey: target,
      amount: hex(amount),
      keysend: true,
      dry_run: true,
      timeout: hex(10),
    });
    if (answer.error) {
      const message = answer.error.message;
      const accepted = /route|path|channel|liquidity|capacity|insufficient/i.test(message);
      console.log(
        accepted
          ? `  OK payload accepted by the node (rejected for routing: ${message})`
          : `  ERR payload rejected: ${message}`,
      );
    } else {
      console.log(`  OK payload accepted, route found: ${JSON.stringify(answer.result)}`);
    }
  } else {
    console.log("\nTip: npm run rail:check -- --pay <pubkey> 1000");
  }

  console.log(
    "\nIf a method is missing, change ONLY src/lib/rail.ts (FnnRail). The rest of the app is rail-agnostic.",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
