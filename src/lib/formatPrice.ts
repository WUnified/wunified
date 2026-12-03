const WHOLE = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const CENTS = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// One price format for every listing price in the app: "$50", "$48.50", "$1,200", and
// "Free" for giveaways. Shared by Marketplace and Chat so they can't disagree again.
export function formatPrice(price: number): string {
  if (price === 0) return 'Free';
  return (Number.isInteger(price) ? WHOLE : CENTS).format(price);
}
