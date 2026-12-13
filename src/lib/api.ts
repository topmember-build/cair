import { NextResponse } from "next/server";
import { asJsonObject } from "./body";
import { DomainError } from "./store";
import { statusForCode } from "./errors";

/**
 * Every API answer is live money and live time, so nothing here may sit in a
 * browser cache. `no-store` is set in one place instead of per route.
 */
function withNoStore(init?: ResponseInit): ResponseInit {
  const headers = new Headers(init?.headers);
  headers.set("cache-control", "no-store");
  return { ...init, headers };
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data as object, withNoStore(init));
}

/**
 * Every failure the product can produce has a stable code and a sentence a
 * worker can read. No stack traces reach the screen.
 *
 * The check is structural, not `instanceof`: in development a hot reload can
 * leave two copies of the store module in memory, and an instanceof check then
 * quietly turns a "you cannot withdraw more than you earned" (400) into a 500.
 * A 400 that becomes a 500 is a bug a worker sees.
 */
function isDomainError(error: unknown): error is DomainError {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "DomainError" &&
    typeof (error as { code?: unknown }).code === "string"
  );
}

export function fail(error: unknown) {
  if (isDomainError(error)) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      withNoStore({ status: statusForCode(error.code) }),
    );
  }
  console.error("[cair] unexpected", error);
  return NextResponse.json(
    { error: { code: "internal", message: "Something went wrong on our side. Try again." } },
    withNoStore({ status: 500 }),
  );
}

export async function readJson<T>(request: Request): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new DomainError("invalid_amount", "Expected a JSON body");
  }
  return asJsonObject<T>(body);
}
