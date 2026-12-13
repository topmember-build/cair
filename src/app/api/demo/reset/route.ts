import { getStore } from "@/lib/server";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Resets the demo shop. Used between video takes, never in production. */
export async function POST() {
  try {
    const store = getStore();
    store.reset();
    return ok({ reset: true, at: Date.now() });
  } catch (error) {
    return fail(error);
  }
}
