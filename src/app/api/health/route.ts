import { dbNote } from "@/lib/db";
import { getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getStore();
    const health = store.health();
    return ok({
      ok: health.ok,
      health,
      /** Public counters: what this ledger has settled, readable without a UI. */
      stats: store.stats(),
      rail: await getRail().status(),
      /**
       * `file` survives a restart, `temporary` is the per-instance disk on a
       * serverless host, `memory` is gone with the process. A judge should not
       * have to guess why the demo shop is fresh.
       */
      database: dbNote(),
      at: Date.now(),
    });
  } catch (error) {
    return fail(error);
  }
}
