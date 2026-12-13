import { DEMO_EMPLOYER_ID, getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getStore();
    const rail = await getRail().status();
    return ok({
      employer: store.getEmployer(DEMO_EMPLOYER_ID),
      workers: store.listWorkers(DEMO_EMPLOYER_ID).map((w) => ({
        id: w.id,
        name: w.name,
        role: w.role,
        ratePerHourSen: w.ratePerHourSen,
      })),
      rail,
      health: store.health(),
      now: Date.now(),
    });
  } catch (error) {
    return fail(error);
  }
}
