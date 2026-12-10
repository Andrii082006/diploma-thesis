export function formatMoney(
  amountMinor: number,
  currency: string
): string {
  const amount =
    Math.abs(amountMinor) / 100;

  return new Intl.NumberFormat(
    'en-US',
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  ).format(amount) + ` ${currency}`;
}