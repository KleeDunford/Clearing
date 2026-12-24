import {
  gladeView,
  isEvening,
  journalDateFor,
  latestNote,
  openOffer,
  storiesSoFar,
} from "@clearing/core";
import { useMemo } from "react";
import { useData, useNow } from "@/data";
import { phaseFor } from "./picture/places";

/** Everything the screen shows, worked out again only when the records or the date change. */
export function useGlade() {
  const data = useData();
  const time = useNow();
  const today = journalDateFor(time);
  const view = useMemo(() => gladeView(data, today), [data, today]);
  /** Visits with something still to say or to ask. */
  const waiting = useMemo(
    () => view.here.filter((v) => v.seenAt === null || openOffer(data, v)).map((v) => v.id),
    [data, view],
  );
  const stories = useMemo(() => storiesSoFar(data), [data]);
  return {
    today,
    view,
    waiting,
    stories,
    /** A thank-you note that came in the last days. */
    note: useMemo(() => latestNote(data, today), [data, today]),
    phase: phaseFor(time),
    /** Nobody has ever come: the first look at the glade. */
    first: view.here.length === 0,
    /** The spring is low and this is the hour when looking back fills it. */
    canLookBack: view.spring === "low" && isEvening(data, time) && !data.reflections[today],
  };
}
