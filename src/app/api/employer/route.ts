import { DEMO_EMPLOYER_ID, getStore, resetAllowed } from "@/lib/server";
import { dbNote } from "@/lib/db";
import { getRail } from "@/lib/rail";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getStore();
    return ok({
      ...store.employerView(DEMO_EMPLOYER_ID),
      rail: await getRail().status(),
      health: store.health(),
      database: dbNote(),
      resetEnabled: resetAllowed(),
      now: Date.now(),
    });
  } catch (error) {
    return fail(error);
  }
}
