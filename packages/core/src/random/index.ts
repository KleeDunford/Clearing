/**
 * Seeded draws. The same words always give the same number, so a retry or a second device sees the
 * same visitors, and tests are exact. Nothing in core calls Math.random.
 */
export function hash(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const c of parts.join("|")) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/** A number in [0, 1). */
export function draw(...parts: (string | number)[]): number {
  return hash(...parts) / 4294967296;
}

export function pick<T>(items: readonly T[], ...parts: (string | number)[]): T | undefined {
  return items[Math.floor(draw(...parts) * items.length)];
}

/** Pick by weight. Items with weight 0 or less are never picked. */
export function pickWeighted<T>(
  items: readonly T[],
  weight: (item: T) => number,
  ...parts: (string | number)[]
): T | undefined {
  const live = items.map((item) => ({ item, w: Math.max(0, weight(item)) })).filter((x) => x.w > 0);
  let at = draw(...parts) * live.reduce((sum, x) => sum + x.w, 0);
  for (const x of live) {
    at -= x.w;
    if (at < 0) return x.item;
  }
  return live[live.length - 1]?.item;
}
