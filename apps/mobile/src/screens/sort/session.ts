import { dropDraft, keepDraft, saveSort, sortStep, stopTimer } from "@clearing/core";
import type { Ms, SortDraft, sortNotice } from "@clearing/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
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
  /** While they sort, the time they picked has gone by, or an hour. They can always go on. */
  notice: ReturnType<typeof sortNotice>;
  /** Closes it from the last page, with whatever was changed there. */
  leave: () => void;
  /** Starts another one in the same room. */
  another: () => void;
}

/** Long enough to be between two words. What they pick is kept with it, so a reload loses nothing. */
const PAUSE = 400;

/**
 * Someone who opened the screen and looked has nothing to keep, so they are asked nothing. An area
 * that a link filled in isn't theirs yet.
 */
const hasBegun = (draft: SortDraft, first: SortDraft) =>
  draft.trail.length > 1 ||
  draft.area.trim() !== first.area.trim() ||
  !!store.getData().drafts.sort;

/**
 * One sort session. Every answer is kept on the device as it is given, so it is still there after a
 * reload, a call or a day away. Reaching the end saves the record and lets the draft go in one
 * commit. If they go back from there to change something, the same record follows.
 */
export function useSortSession(first: SortDraft, onLeave: () => void) {
  const [draft, setDraft] = useState(first);
  const [saved, setSaved] = useState(false);
  /**
   * For the times the screen goes away without asking: a swipe, or the phone closing the app.
   * "changed" is a saved session they went back into and wrote on.
   */
  const latest = useRef<{ draft: SortDraft; is: "open" | "saved" | "changed" | "left" }>({
    draft,
    is: "open",
  });
  const soon = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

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
    tap("done");
  };

  const move: StepProps["move"] = (to) => {
    clearTimeout(soon.current);
    const next = to(latest.current.draft, now());
    show(next);
    if (saved || sortStep(next) === "done") save(next);
    else keep(next);
  };

  const [keepPlace] = useState(() => () => {
    clearTimeout(soon.current);
    const place = latest.current;
    if (place.is === "changed") {
      void commit(saveSort(store.getData(), place.draft, now()));
      place.is = "saved";
    }
    if (place.is === "open" && hasBegun(place.draft, first)) keep(place.draft);
  });
  useEffect(() => {
    const place = latest.current;
    // The timer goes on counting while the phone is in a pocket, so it is kept running here.
    const sub = AppState.addEventListener("change", (state) => state !== "active" && keepPlace());
    if (Platform.OS === "web") window.addEventListener("pagehide", keepPlace);
    return () => {
      sub.remove();
      if (Platform.OS === "web") window.removeEventListener("pagehide", keepPlace);
      place.draft = stopped(place.draft);
      keepPlace();
    };
  }, [keepPlace]);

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
        clearTimeout(soon.current);
        soon.current = setTimeout(keepPlace, PAUSE);
      },
      move,
      leave: close,
    } satisfies Partial<StepProps>,
    /** False when there is nothing to lose by closing. */
    asksBeforeClosing: () => !saved && hasBegun(draft, first),
    close,
    keepAndLeave: () => {
      keep(stopped(draft));
      leave();
    },
    dropAndLeave: () => {
      // Nothing that was still to be kept may bring it back.
      clearTimeout(soon.current);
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
