import { getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Resolve a payout left in an unknown state. The store asks the rail what
 * happened to the payment hash and only then settles or reverses the ledger.
 * A payment still in flight stays `paying`; the caller asks again later.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const store = getStore();
    const payout = await store.reconcilePayout(id, getRail());
    return ok({ payout, state: store.workerState(payout.workerId) });
  } catch (error) {
    return fail(error);
  }
}
