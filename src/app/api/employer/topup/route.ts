import { DEMO_EMPLOYER_ID, getStore } from "@/lib/server";
import { getRail } from "@/lib/rail";
import { fail, ok, readJson } from "@/lib/api";
import { DomainError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { amountRupiah?: number };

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

    const store = getStore();
    const result = await store.topUp(DEMO_EMPLOYER_ID, Math.round(amountRupiah * 100), getRail());
    return ok({
      ...result,
      view: { ...store.employerView(DEMO_EMPLOYER_ID), rail: await getRail().status() },
    });
  } catch (error) {
    return fail(error);
  }
}
