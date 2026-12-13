import { getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getStore();
    return ok({
      ok: store.health().ok,
      health: store.health(),
      rail: await getRail().status(),
      at: Date.now(),
    });
  } catch (error) {
    return fail(error);
  }
}
