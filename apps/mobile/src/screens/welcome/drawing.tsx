import type { SpotName } from "@clearing/content";
import { Spot } from "@/components/art";
import { useRoom } from "@/screens/today/use-room";

/** A drawing over a question. On a short screen it stays away, so the question isn't pushed off. */
export function Drawing({ name }: { name: SpotName }) {
  return useRoom().height >= 640 ? <Spot name={name} size={112} /> : null;
}
