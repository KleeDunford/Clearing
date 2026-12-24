import type { FlowerName } from "@clearing/core";
import { Sketch, Spot } from "@/components/art";
import { packets } from "./packets";

/** A seed packet with the flower that is named on it. Without a kind, any seeds. */
export function Packet({ kind, size }: { kind?: string; size: number }) {
  const known = kind !== undefined && Object.hasOwn(packets, kind);
  return known ? (
    <Sketch drawing={packets[kind as FlowerName]} size={size} />
  ) : (
    <Spot name="seeds" size={size} />
  );
}
