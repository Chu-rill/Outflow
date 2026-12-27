export type Direction = 'out' | 'in';

/** Money is stored in cents, where positive is money out and negative is money in. */
export function toCents(dollars: number, direction: Direction = 'out') {
  const cents = Math.round(dollars * 100);
  return direction === 'in' ? -cents : cents;
}
