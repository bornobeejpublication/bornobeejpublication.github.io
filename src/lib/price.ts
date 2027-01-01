const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function parsePriceNumber(raw?: string): number | null {
  if (!raw) return null;
  const ascii = raw
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[^\d.]/g, '');
  if (!ascii) return null;
  const num = Number(ascii);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num);
}

export function formatBDT(amount: number): string {
  return `৳${toBengaliDigits(amount)}`;
}

export function getDiscountPercent(priceRaw?: string, originalRaw?: string): number | null {
  const price = parsePriceNumber(priceRaw);
  const original = parsePriceNumber(originalRaw);
  if (!price || !original || original <= price) return null;
  return Math.round(((original - price) / original) * 100);
}
