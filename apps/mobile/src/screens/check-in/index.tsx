import { checkInDue, checkInsOf } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useState } from "react";
import { store, useData, useToday } from "@/data";
import { keptAnswers } from "./answers";
import { CheckInFlow } from "./check-in-flow";
import { PastChecks } from "./past-checks";

/**
 * Opens on the check when there is one to do: the first, one that is due, or one left half-way.
 * Otherwise it opens on the checks so far.
 */
export function CheckInScreen() {
  const data = useData();
  const today = useToday();
  const [view, setView] = useState<"check" | "past">(() =>
    keptAnswers(store.getData()) ||
    !checkInsOf(store.getData()).length ||
    checkInDue(store.getData(), today)
      ? "check"
      : "past",
  );
  /** The saved check they are changing. It stays the check of its own day. */
  const [changing, setChanging] = useState<DateKey | null>(null);

  if (view === "past")
    return (
      <PastChecks
        data={data}
        today={today}
        onCheck={(day) => {
          setChanging(day);
          setView("check");
        }}
      />
    );
  return <CheckInFlow changing={changing} today={today} onPast={() => setView("past")} />;
}
