import { getStore, resetAllowed } from "@/lib/server";
import { setSimulatedFailure } from "@/lib/rail";
import { fail, ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Resets the demo shop. This is a video-take tool, not a public action: on a
 * shared judge demo, one visitor must not be able to wipe another visitor's
 * payout. Enabled in development, or in production with CAIR_ALLOW_RESET=1.
 */
export async function POST() {
  try {
    if (!resetAllowed()) {
      return ok(
        {
          error: {
            code: "reset_disabled",
            message:
              "Reset is disabled on this deployment. It is enabled locally, or with CAIR_ALLOW_RESET=1.",
          },
        },
        { status: 403 },
      );
    }
    const store = getStore();
    store.reset();
    setSimulatedFailure(false);
    return ok({ reset: true, at: Date.now() });
  } catch (error) {
    return fail(error);
  }
}
