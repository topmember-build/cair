/**
 * One idempotency key per withdrawal intent.
 *
 * The server deduplicates on this key. The client keeps the key across a
 * retry of the same worker and amount so a response lost after the rail paid
 * is replayed instead of paying a second time. A different amount, a different
 * worker, or a terminal answer starts a new intent with a new key.
 */
export type PendingWithdrawal = {
  key: string;
  workerId: string;
  amountSen: number;
};

export function keyForWithdrawal(
  pending: PendingWithdrawal | null,
  workerId: string,
  amountSen: number,
  makeKey: () => string,
): PendingWithdrawal {
  if (pending && pending.workerId === workerId && pending.amountSen === amountSen) {
    return pending;
  }
  return { key: makeKey(), workerId, amountSen };
}
