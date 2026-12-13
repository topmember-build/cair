import { getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const store = getStore();
    return ok({ ...store.workerState(id), rail: await getRail().status(), now: Date.now() });
  } catch (error) {
    return fail(error);
  }
}
