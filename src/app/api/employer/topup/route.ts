import { DEMO_EMPLOYER_ID, getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok, readJson } from "@/lib/api";
import { DomainError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { amountRupiah?: number; idempotencyKey?: string };

export async function POST(request: Request) {
  try {
    const body = await readJson<Body>(request);
    const amountRupiah = Number(body.amountRupiah);
    if (!Number.isFinite(amountRupiah) || amountRupiah <= 0) {
      throw new DomainError("invalid_amount", "Top-up must be a positive amount");
    }
    if (amountRupiah > 20_000_000) {
      throw new DomainError("invalid_amount", "Top-up is capped at Rp 20.000.000 per movement");
    }
    const rawKey = body.idempotencyKey === undefined ? "" : String(body.idempotencyKey).trim();
    if (rawKey !== "" && (rawKey.length < 8 || rawKey.length > 100)) {
      throw new DomainError("invalid_amount", "An idempotency key must be 8 to 100 characters");
    }
    const idempotencyKey = rawKey === "" ? undefined : rawKey;

    const store = getStore();
    const topup = await store.topUp(
      DEMO_EMPLOYER_ID,
      Math.round(amountRupiah * 100),
      getRail(),
      Date.now(),
      idempotencyKey,
    );
    return ok({
      ...topup,
      view: { ...store.employerView(DEMO_EMPLOYER_ID), rail: await getRail().status() },
    });
  } catch (error) {
    return fail(error);
  }
}
