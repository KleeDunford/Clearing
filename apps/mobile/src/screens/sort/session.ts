import { dropDraft, keepDraft, rewardSummary, saveSort, sortStep, stopTimer } from "@clearing/core";
import type { Ms, SortDraft } from "@clearing/core";
import { rewardLine } from "@clearing/content/glade";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";

/** What every step of the session gets. */
export interface StepProps {
  draft: SortDraft;
  /** Changes an answer on this step. */
  edit: (patch: Partial<SortDraft>) => void;
  /** Goes to another step with one of core's moves, and keeps the place. */
  move: (to: (draft: SortDraft, at: Ms) => SortDraft) => void;
  /** The time they picked has gone by while they sort. They can go on for as long as they like. */
  reached: boolean;
  /** What the session brought to the clearing. Empty until it is saved. */
  reward: string;
  /** Closes it from the last page, with whatever was changed there. */
  leave: () => void;
}

/**
 * Someone who opened the screen and looked has nothing to keep, so they are asked nothing. An area
 * that a link filled in isn't theirs yet.
 */
const hasBegun = (draft: SortDraft, first: SortDraft) =>
  draft.trail.length > 1 ||
  draft.area.trim() !== first.area.trim() ||
  !!store.getData().drafts.sort;

/**
 * One sort session. Every step it reaches is kept on the device, so it is still there after a
 * reload, a call or a day away. Reaching the end saves the record and lets the draft go in one
 * commit. If they go back from there to change something, the same record follows.
 */
export function useSortSession(first: SortDraft, onLeave: () => void) {
  const [draft, setDraft] = useState(first);
  const [saved, setSaved] = useState(false);
  const [reward, setReward] = useState("");
  /**
   * For the times the screen goes away without asking: a swipe, or the phone closing the app.
   * "changed" is a saved session they went back into and wrote on.
   */
  const latest = useRef<{ draft: SortDraft; is: "open" | "saved" | "changed" | "left" }>({
    draft,
    is: "open",
  });

  const show = (next: SortDraft) => {
    latest.current.draft = next;
    setDraft(next);
  };

  const save = (next: SortDraft) => {
    const before = store.getData();
    void commit([...saveSort(before, next, now()), ...dropDraft(before, "sort")]);
    latest.current.is = "saved";
    if (saved) return;
    setSaved(true);
    setReward(rewardLine(rewardSummary(before, store.getData())));
    tap("done");
  };

  const move: StepProps["move"] = (to) => {
    const next = to(latest.current.draft, now());
    show(next);
    if (saved || sortStep(next) === "done") save(next);
    else keep(next);
  };

  useEffect(() => {
    const place = latest.current;
    const keepPlace = () => {
      if (place.is === "changed") void commit(saveSort(store.getData(), place.draft, now()));
      if (place.is === "open" && hasBegun(place.draft, first)) keep(place.draft);
    };
    // The timer goes on counting while the phone is in a pocket, so it is kept running here.
    const sub = AppState.addEventListener("change", (state) => state !== "active" && keepPlace());
    return () => {
      sub.remove();
      place.draft = stopped(place.draft);
      keepPlace();
    };
  }, [first]);

  const leave = useCallback(() => {
    if (latest.current.is === "left") return;
    latest.current.is = "left";
    onLeave();
  }, [onLeave]);

  /** Closes at any point. After the end, whatever they went back and changed is saved too. */
  const close = () => {
    if (latest.current.is === "changed") save(latest.current.draft);
    leave();
  };

  return {
    step: {
      draft,
      edit: (patch) => {
        if (saved) latest.current.is = "changed";
        show({ ...latest.current.draft, ...patch });
      },
      move,
      reward,
      leave: close,
    } satisfies Omit<StepProps, "reached"> as Omit<StepProps, "reached">,
    /** False when there is nothing to lose by closing. */
    asksBeforeClosing: () => !saved && hasBegun(draft, first),
    close,
    keepAndLeave: () => {
      keep(stopped(draft));
      leave();
    },
    dropAndLeave: () => {
      void commit(dropDraft(store.getData(), "sort"));
      leave();
    },
  };
}

const stopped = (draft: SortDraft): SortDraft => ({
  ...draft,
  timer: stopTimer(draft.timer, now()),
});

const keep = (draft: SortDraft) => {
  void commit(keepDraft(store.getData(), "sort", draft, now()));
};
