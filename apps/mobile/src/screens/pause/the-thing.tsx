import { priceLabel, withPrice } from "@clearing/content/pause";
import type { PauseDraft } from "@clearing/core";
import { T } from "@/components";

/** What it is, with its price beside it: "Winter coat, $89". Nothing where they said neither. */
export function TheThing({ item, price }: Pick<PauseDraft, "item" | "price">) {
  const name = item.trim();
  const line = name ? withPrice(name, price) : price ? priceLabel(price) : "";
  return line ? <T as="strong">{line}</T> : null;
}
