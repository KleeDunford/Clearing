/** What a place says about how a thing would come in. */
import { list } from "../data";
import type { Data, Id, Place, Route } from "../types";

const ROUTE_FOR: Record<Place, Route> = {
  shop: "bought",
  online: "bought",
  post: "free",
  thrift: "bought",
  curbside: "found",
  freeTable: "free",
  person: "gift",
  home: "bought",
  other: "bought",
};
/** A store means bought and a curb means found. These don't say (a post can have a price), so ask. */
export const asksRoute = ({ place }: { place: Place | null }): boolean =>
  place === "post" || place === "home" || place === "other";
/**
 * How it would come in. Their answer, unless they have since picked a place that settles it. A post
 * with a price on it is bought, and one without is most likely free.
 */
export const routeOf = ({
  place,
  route,
  price = null,
}: {
  place: Place | null;
  route: Route | null;
  price?: number | null;
}): Route => {
  const said = place === null || asksRoute({ place }) ? route : null;
  return said ?? (place === "post" && price ? "bought" : ROUTE_FOR[place ?? "other"]);
};

/** So many of the last ones have to have been online before the next one is taken to be. */
const ONLINE_LAST = 2;

/**
 * It is in an online store: they said so, or they haven't said yet and the last ones were. Then the
 * words are "Buy it" and "Don't buy it", and the thoughts about carts and sales come first.
 */
export function isOnline(data: Data, { id, place }: { id?: Id; place: Place | null }): boolean {
  if (place !== null) return place === "online";
  const last = list(data, "pauses")
    .filter((p) => p.id !== id && !p.placeSkipped && !p.practiceTrip)
    .slice(-ONLINE_LAST);
  return last.length === ONLINE_LAST && last.every((p) => p.place === "online");
}
