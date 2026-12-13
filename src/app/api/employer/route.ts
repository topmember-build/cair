import { DEMO_EMPLOYER_ID, getStore } from "@/lib/server";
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
      now: Date.now(),
    });
  } catch (error) {
    return fail(error);
  }
}
