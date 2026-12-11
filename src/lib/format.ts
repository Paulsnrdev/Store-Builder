// Fixed locale so server and client render identical strings (no hydration mismatch).
export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}
