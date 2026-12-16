/**
 * HTTP mapping for domain failures.
 *
 * Kept apart from the route helpers so it can be tested without importing
 * `next/server`, and so a status can never be decided in two places.
 */
export const STATUS_BY_CODE: Record<string, number> = {
  invalid_amount: 400,
  over_earned: 400,
  idempotency_conflict: 409,
  not_funded: 409,
  no_open_shift: 409,
  not_found: 404,
  not_simulated: 409,
  rail_failed: 502,
  rail_unknown: 502,
};

/**
 * A domain failure is never a 500. Anything with a known code is the caller's
 * problem to fix (400-class), except a rail failure, which is ours (502).
 */
export function statusForCode(code: string): number {
  return STATUS_BY_CODE[code] ?? 400;
}
