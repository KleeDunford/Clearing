import { checkInDue, checkInsOf } from "@clearing/core";
import { useState } from "react";
import { store, useData, useToday } from "@/data";
import { answersOn, keptAnswers, NO_ANSWERS } from "./answers";
import type { CheckInDraft } from "./answers";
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
  const [start, setStart] = useState<CheckInDraft>(NO_ANSWERS);

  if (view === "past")
    return (
      <PastChecks
        data={data}
        today={today}
        onCheck={() => {
          setStart(answersOn(data, today));
          setView("check");
        }}
      />
    );
  return <CheckInFlow start={start} today={today} onPast={() => setView("past")} />;
}
