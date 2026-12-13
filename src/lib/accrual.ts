import { MS_PER_HOUR } from "./money";

/**
 * Accrual is a pure function of (rate, shift window, now). Nothing ticks and
 * nothing is written to the database per second — the worker's screen and the
 * server's authoritative state run the exact same code, so the counter and the
 * payout can never disagree.
 */
export type ShiftWindow = {
  startedAt: number;
  endedAt: number | null;
};

/** A shift cannot run for ever: the system closes it after twelve hours. */
export const MAX_SHIFT_MS = 12 * 60 * 60 * 1000;

export function elapsedMs(shift: ShiftWindow, now: number): number {
  const end = shift.endedAt ?? now;
  return Math.min(MAX_SHIFT_MS, Math.max(0, end - shift.startedAt));
}

export function accruedSen(ratePerHourSen: number, shift: ShiftWindow, now: number): number {
  if (ratePerHourSen <= 0) return 0;
  return Math.floor((ratePerHourSen * elapsedMs(shift, now)) / MS_PER_HOUR);
}

/** Per-second earnings, in sen — used only for the live ticker's label. */
export function perSecondSen(ratePerHourSen: number): number {
  return ratePerHourSen / (MS_PER_HOUR / 1000);
}
