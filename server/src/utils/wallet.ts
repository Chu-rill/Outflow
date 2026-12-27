/** Reads the amount text Shortcuts sends, such as "$5.40", "CA$1,204.10" or "5,40 $". Returns null if there is no usable amount. */
export function parseWalletAmount(text: string): number | null {
  let digits = text.replace(/[^\d.,]/g, '');
  digits = /,\d{2}$/.test(digits) ? digits.replace(/\./g, '').replace(',', '.') : digits.replace(/,/g, '');
  const cents = Math.round(parseFloat(digits) * 100);
  return cents > 0 && cents < 100_000_000 ? cents : null;
}
