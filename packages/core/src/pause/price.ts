/**
 * "$1,250.50" to 1250.5, "12,50" to 12.5 and "about 10 dollars" to 10. A comma or a point with two
 * digits or one after it is for cents, with three after it for thousands. Null for anything that has
 * no one price in it, "2 for 5", and for less than nothing.
 */
export function parsePrice(text: string): number | null {
  const [number, ...others] = text.match(/\d[\d.,]*|[.,]\d+/g) ?? [];
  if (!number || others.length || /[-−]\s*\D?\s*$/.test(text.slice(0, text.indexOf(number))))
    return null;
  const plain = number.replace(/[.,]$/, "").replace(/[.,](?=\d{3}(?:[.,]|$))/g, "");
  return /^\d{0,7}([.,]\d{1,2})?$/.test(plain) ? Number(plain.replace(",", ".")) : null;
}

/** Something is in the price box, and no price can be read from it. */
export const priceUnclear = (draft: { priceTyped?: string }): boolean =>
  !!draft.priceTyped?.trim() && parsePrice(draft.priceTyped) === null;
