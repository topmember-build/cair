/**
 * Money is always an integer count of "sen" (1/100 rupiah).
 *
 * Rupiah has no circulating subunit, but we keep two decimal places for two
 * reasons: (1) per-second accrual must not truncate to zero, and (2) converting
 * to an on-chain UDT (8 decimals) stays lossless. No floating point is ever
 * used for a balance.
 */
export const SEN_PER_RUPIAH = 100;
export const MS_PER_HOUR = 3_600_000;

export function rupiahToSen(rupiah: number): number {
  return Math.round(rupiah * SEN_PER_RUPIAH);
}

export function senToRupiah(sen: number): number {
  return sen / SEN_PER_RUPIAH;
}

function group(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "Rp 1.500.000", deterministic, no locale dependency. */
export function formatIDR(sen: number, opts: { withSen?: boolean } = {}): string {
  const sign = sen < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(sen));
  const whole = Math.floor(abs / SEN_PER_RUPIAH);
  const frac = abs % SEN_PER_RUPIAH;
  const base = `Rp ${group(String(whole))}`;
  if (opts.withSen && frac !== 0) {
    return `${sign}${base},${String(frac).padStart(2, "0")}`;
  }
  return `${sign}${base}`;
}

/** "1.500.000", value only, for inputs and compact displays. */
export function formatNumber(sen: number): string {
  return group(String(Math.floor(Math.abs(sen) / SEN_PER_RUPIAH)));
}

/**
 * Parse a whole-rupiah amount typed by a worker ("7500", "7.500", "Rp 7.500")
 * into integer sen. Returns null for empty, zero, or oversized input. IDR has
 * no circulating subunit, so the typed unit is whole rupiah.
 */
export function parseRupiahInput(text: string): number | null {
  const digits = text.replace(/[^\d]/g, "");
  if (digits.length === 0 || digits.length > 12) return null;
  const rupiah = Number(digits);
  if (!Number.isSafeInteger(rupiah) || rupiah <= 0) return null;
  return rupiah * SEN_PER_RUPIAH;
}

export function assertSen(value: number, label = "amount"): number {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${label} must be a safe integer number of sen, got ${value}`);
  }
  return value;
}
