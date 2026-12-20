const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const rupeesAndPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Indian price format: 125000 → "₹1,25,000", 899.5 → "₹899.50".
 * Whole numbers drop the ".00".
 */
export function formatPrice(value: number | string): string {
  const amount = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(amount)) return "—";
  return Number.isInteger(amount) ? wholeRupees.format(amount) : rupeesAndPaise.format(amount);
}

/** Price as typed into an input: 2450 → "2450", 899.5 → "899.50". */
export function priceInputValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
