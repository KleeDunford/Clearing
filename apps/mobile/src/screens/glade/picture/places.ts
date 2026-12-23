/** What the picture shows and where everyone stands. Pure, so it can be tested without a screen. */
import type { AreaId, Ms, Visit } from "@clearing/core";
import { VISITOR_SCALE, isVisitor } from "../art/characters";
import type { VisitorArtId } from "../art/characters";
import { placesFor } from "../art/scene";
import type { GladePhase, VisitorPlace } from "../art/scene";

/** The light for the hour. A window shows the time it is, so the dark look does not change this. */
export function phaseFor(now: Ms): GladePhase {
  const hour = new Date(now).getHours();
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 21) return "dusk";
  return "night";
}
export const isDim = (phase: GladePhase) => phase === "night";

/** Who goes to the water, once there is water to go to. */
const LIKES: Partial<Record<VisitorArtId, readonly AreaId[]>> = {
  heron: ["pond", "stream"],
  otter: ["stream", "pond"],
};
/**
 * Where the others stand, best first. One or two stand in the middle and face each other; from
 * three on, somebody comes to the front. The far places (orchard, hilltop) are never used: from
 * there nobody could be tapped.
 */
const placesOrder = (count: number) =>
  count < 3
    ? ["right", "left", "front", "pond", "stream", "spring"]
    : ["front", "left", "right", "pond", "stream", "spring"];

/**
 * How big each visitor is painted. VISITOR_SCALE is close to nature, which leaves a robin the size
 * of a thumbnail; on a phone the smallest are drawn larger, as in a picture book.
 */
export const presence = (id: VisitorArtId) => 1.2 * VISITOR_SCALE[id] ** 0.7;

export interface Standing {
  visit: Visit;
  id: VisitorArtId;
  place: VisitorPlace;
}

/**
 * One place each. Small visitors stand nearest, where they can be seen; tall ones further back,
 * where they don't hide anybody.
 */
export function whereTheyStand(here: readonly Visit[], areas: readonly AreaId[]): Standing[] {
  const places = placesFor(areas);
  const taken = new Set<string>();
  const known = here.flatMap((visit) =>
    isVisitor(visit.visitorId) ? [{ visit, id: visit.visitorId }] : [],
  );
  return known
    .sort((a, b) => VISITOR_SCALE[a.id] - VISITOR_SCALE[b.id])
    .flatMap(({ visit, id }) => {
      const wanted = [...(LIKES[id] ?? []), ...placesOrder(known.length)];
      const place = wanted
        .map((name) => places.find((p) => p.id === name))
        .find((p) => p && !taken.has(p.id));
      if (!place) return [];
      taken.add(place.id);
      return [{ visit, id, place }];
    });
}

/**
 * How big the picture is. It takes the screen except for a strip that holds the title and who is
 * here, so there is always something to read, and a reason to scroll. `height` is without the tabs.
 */
export function pictureSize(width: number, height: number): { width: number; height: number } {
  const wanted = Math.max(height - 246, width * 1.2);
  // Outside these shapes the picture would lose its sides, or its sky and the nearest visitor.
  const tall = Math.min(wanted, width * 1.6, 760);
  return { width: Math.min(width, tall * 1.5), height: Math.round(tall) };
}
