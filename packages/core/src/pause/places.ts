/** What a place says about how a thing would come in. */
import type { Place, Route } from "../types";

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
