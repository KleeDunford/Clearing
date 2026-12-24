/** What the picture shows and where everyone stands. Pure, so it can be tested without a screen. */
import type { AreaId, Ms, Visit } from "@clearing/core";
import { VISITOR_SCALE, isVisitor } from "../art/characters";
import type { VisitorArtId } from "../art/characters";
import { placesFor, SAFE } from "../art/scene";
import type { GladePhase, VisitorPlace } from "../art/scene";

/** The light for the hour. A window shows the time it is, so the dark look does not change this. */
export function phaseFor(now: Ms): GladePhase {
  const hour = new Date(now).getHours();
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 21) return "dusk";
  return "night";
}
/** Moonlight. At dusk everyone still has the last of the sun on them. */
export const isNight = (phase: GladePhase) => phase === "night";
/** When the lantern is lit, and the time on a phone's own clock should be white. */
export const isDark = (phase: GladePhase) => phase === "dusk" || phase === "night";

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

/**
 * Whoever has something to say has come a step closer, and lifted their head. That is all: the
 * words are in the list under the picture, and nothing hangs over anybody.
 */
export const nearer = (place: VisitorPlace): VisitorPlace => ({
  ...place,
  y: Math.min(place.y + 14, SAFE.bottom - 2),
  scale: place.scale * 1.16,
});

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
  const known = here.flatMap((visit) =>
    isVisitor(visit.visitorId) ? [{ visit, id: visit.visitorId }] : [],
  );
  const taken = new Map<string, VisitorPlace>();
  for (const { visit, id } of [...known].sort(
    (a, b) => VISITOR_SCALE[a.id] - VISITOR_SCALE[b.id],
  )) {
    const place = [...(LIKES[id] ?? []), ...placesOrder(known.length)]
      .map((name) => places.find((p) => p.id === name))
      .find((p) => p && ![...taken.values()].includes(p));
    if (place) taken.set(visit.id, place);
  }
  // In the order they came in, the one with a story first, because it is read out that way.
  return known.flatMap(({ visit, id }) => {
    const place = taken.get(visit.id);
    return place ? [{ visit, id, place }] : [];
  });
}

/**
 * How big the picture is, in a window without its tabs. It takes the screen except for a strip that
 * holds the title and the first thing to do, so there is always a reason to look further down.
 */
export function pictureSize(
  window: { width: number; height: number },
  textScale: number,
  /** The first look, before anybody has come. Then the picture leaves room for all there is to read. */
  first: boolean,
): { width: number; height: number } {
  const { width, height } = window;
  const strip = (first ? 262 : 246) + (textScale - 1) * 200;
  // On the smallest phones it is about as wide as it is tall, so that the first thing to do still
  // shows at the edge of the screen, but never so small that a robin can't be made out.
  const least = first ? 230 : Math.max(280, Math.min(width / Math.sqrt(textScale), height * 0.78));
  // Outside these shapes it would lose its sides, or its sky and whoever is nearest.
  const tall = Math.round(Math.min(Math.max(height - strip, least), width * 1.6, 760));
  return { width: Math.round(Math.min(width, tall * 1.5)), height: tall };
}
