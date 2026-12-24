import type { VisitorName } from "@clearing/core";
import type { Drawing } from "@/components/art";
import { deer, deerAt } from "./deer";
import { fox } from "./fox";
import { hedgehog, hedgehogAt } from "./hedgehog";
import { heron } from "./heron";
import { otter } from "./otter";
import { owl } from "./owl";
import { rabbit } from "./rabbit";
import { robin } from "./robin";
import { traveler } from "./traveler";

/**
 * Everyone who comes by, as they are drawn on paper. In the picture itself they are painted: the
 * files one folder up. European animals, as they are: this robin is the small one with the orange
 * face.
 */
export const portraits: Record<VisitorName, Drawing> = {
  robin,
  hedgehog,
  rabbit,
  heron,
  fox,
  owl,
  deer,
  otter,
  traveler,
};

/** Somebody as they look at one part of their story. */
export function portraitOf(id: VisitorName, part?: number): Drawing {
  if (part === undefined) return portraits[id];
  return id === "deer" ? deerAt(part) : id === "hedgehog" ? hedgehogAt(part) : portraits[id];
}
