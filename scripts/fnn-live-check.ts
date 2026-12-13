/**
 * Drives the real FnnRail adapter against a local node.
 *
 *   npx tsx scripts/fnn-live-check.ts
 *
 * Prints the node's own status, creates a real invoice, and attempts a keysend.
 * With no funded channel the payment is expected to fail — the point is that it
 * fails at routing, not at validation, which is what proves the adapter's
 * payload shape.
 */
import { FnnRail, RUSD_TESTNET } from "../src/lib/rail";

async function main() {
  const rail = new FnnRail("http://127.0.0.1:8227", null, RUSD_TESTNET);

  console.log("status:", JSON.stringify(await rail.status(), null, 2));

  try {
    const deposit = await rail.deposit({
      employerId: "emp_sari",
      amountSen: 500_000,
      reference: "live-check",
    });
    console.log("deposit (real new_invoice):", deposit);
  } catch (error) {
    console.log("deposit failed:", (error as Error).message);
  }

  try {
    const payout = await rail.payout({
      workerId: "w_rina",
      amountSen: 1_000,
      reference: "live-check",
      // A real, non-self peer. Paying yourself is refused by fnn before routing,
      // which would hide whether our payload was valid at all.
      targetPubkey:
        process.argv[2] ?? "0313dcf9cf18711b1b473a78ea56222dc44dcbfdf559d24dd937a0657d3bcb108f",
    });
    console.log("payout:", payout);
  } catch (error) {
    console.log("payout (expected without a funded channel):", (error as Error).message);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
