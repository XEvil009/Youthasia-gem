export function formatIndianCurrency(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new TypeError("Amount must be a finite number.");
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);
}
