import type { SpotName } from "@clearing/content";
import { Spot } from "@/components/art";
import { useDrawing } from "@/theme";

/** A drawing over a question. */
export function Drawing({ name }: { name: SpotName }) {
  return <Spot name={name} size={useDrawing().spot} />;
}
