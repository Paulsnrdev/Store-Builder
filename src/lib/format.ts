// Fixed locale so server and client render identical strings (no hydration mismatch).
export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}

/** Any ISO currency code. Whole amounts drop the kobo/cents so ₦5,000 doesn't read as ₦5,000.00. */
export function formatMoney(amount: number, currency = "NGN"): string {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    // Intl throws on an unknown code; a store's currency is free text in the database.
    return `${currency} ${amount.toLocaleString("en-NG")}`;
  }
}

// Emails are read away from the app, so dates are pinned to Nigerian time rather
// than whatever zone the server happens to run in (UTC on Vercel).
const LAGOS = "Africa/Lagos";

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: LAGOS }).format(date);
}

export function formatDateTime(date: Date): string {
  const time = new Intl.DateTimeFormat("en-NG", { timeStyle: "short", timeZone: LAGOS }).format(date);
  return `${formatDate(date)}, ${time} WAT`;
}
