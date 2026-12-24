import type { TodayAction } from "@clearing/core";
import { Spot } from "@/components/art";
import { SafetyArt } from "@/screens/safety/drawings";
import { drawingFor } from "./words";

/** The drawing for something on Today: the same one that its own page has. */
export function ActionArt({ action, size }: { action: TodayAction; size: number }) {
  if (action.kind === "safety") return <SafetyArt item={action.item} size={size} />;
  const name = drawingFor(action);
  return name && <Spot name={name} size={size} />;
}
