import { fail, ok, readJson } from "@/lib/api";
import { getRail, setSimulatedFailure } from "@/lib/rail";
import { DomainError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { armed?: boolean };

/**
 * One-shot failure test for the owner console. Only the simulated rail can
 * be armed: on a real Fiber node the next payout is real money and must never
 * be forced to fail from a demo button.
 */
export async function POST(request: Request) {
  try {
    const body = await readJson<Body>(request);
    if (body.armed !== undefined && typeof body.armed !== "boolean") {
      throw new DomainError("invalid_amount", "armed must be true or false");
    }
    const state = setSimulatedFailure(body.armed !== false);
    if (state === null) {
      throw new DomainError(
        "not_simulated",
        "The failure test is only available on the simulated rail.",
      );
    }
    return ok({ available: true, armed: state, rail: await getRail().status() });
  } catch (error) {
    return fail(error);
  }
}
