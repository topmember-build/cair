import { getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok, readJson } from "@/lib/api";
import { DomainError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { action?: "start" | "stop" };

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await readJson<Body>(request);
    const store = getStore();
    const rail = getRail();

    if (body.action === "start") {
      const shift = store.startShift(id);
      return ok({ state: store.workerState(id), shift, settled: null });
    }

    if (body.action === "stop") {
      store.stopShift(id);
      const settled = await store.settleShift(id, rail);
      return ok({ state: store.workerState(id), shift: null, settled });
    }

    throw new DomainError("invalid_amount", 'action must be "start" or "stop"');
  } catch (error) {
    return fail(error);
  }
}
