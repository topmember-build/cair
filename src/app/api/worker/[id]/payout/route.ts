import { getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok, readJson } from "@/lib/api";
import { DomainError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { amountSen?: number; idempotencyKey?: string };

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await readJson<Body>(request);
    const amountSen = Number(body.amountSen);
    const key = String(body.idempotencyKey ?? "");

    if (!Number.isSafeInteger(amountSen) || amountSen <= 0) {
      throw new DomainError("invalid_amount", "Withdrawal must be a positive amount");
    }
    if (key.length < 8 || key.length > 100) {
      throw new DomainError("invalid_amount", "A stable idempotency key is required");
    }

    const store = getStore();
    const payout = await store.requestPayout(id, amountSen, key, getRail());
    return ok({ payout, state: store.workerState(id) });
  } catch (error) {
    return fail(error);
  }
}
