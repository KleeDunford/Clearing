import {
  draftOf,
  isCounting,
  MINUTE_MS,
  newSortDraft,
  putDownSort,
  sortBack,
  sortProgress,
  sortResume,
  sortStep,
  stopTimer,
} from "@clearing/core";
import type { SortDraft, SortStep } from "@clearing/core";
import { placeName, sortWords } from "@clearing/content/sort";
import { randomUUID } from "expo-crypto";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useCallback, useState } from "react";
import type { ComponentType } from "react";
import { Flow } from "@/components";
import type { FlowProps } from "@/components";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";
import { afterButtons, AfterStep } from "./after";
import { areaButtons, AreaStep } from "./area";
import { FinishArt, finishButtons, finishOf, FinishStep } from "./finish";
import { guessButtons, GuessStep } from "./guess";
import { LeaveSheet } from "./leave-sheet";
import { maybeButtons, MaybeStep } from "./maybe-step";
import { notesButtons, NotesStep } from "./notes";
import { pilesButtons, PilesStep } from "./piles";
import { planButtons, PlanStep } from "./plan";
import { Resume } from "./resume";
import { useSortSession } from "./session";
import type { StepProps } from "./session";
import { sortingButtons, SortingStep } from "./sorting";
import { useScreenOn, useSorted, useTimeUp } from "./use-timer";

/** What a step puts at the bottom of the page. */
type Buttons = (step: StepProps) => Pick<FlowProps, "next" | "footer" | "skip">;

const STEPS: Record<SortStep, { Body: ComponentType<StepProps>; buttons: Buttons }> = {
  area: { Body: AreaStep, buttons: areaButtons },
  guess: { Body: GuessStep, buttons: guessButtons },
  sorting: { Body: SortingStep, buttons: sortingButtons },
  after: { Body: AfterStep, buttons: afterButtons },
  piles: { Body: PilesStep, buttons: pilesButtons },
  plan: { Body: PlanStep, buttons: planButtons },
  maybe: { Body: MaybeStep, buttons: maybeButtons },
  done: { Body: FinishStep, buttons: finishButtons },
  notes: { Body: NotesStep, buttons: notesButtons },
};
/** Where the spot's name stands over the title: while they are about to work on it, or do. */
const NAMED: readonly SortStep[] = ["guess", "sorting"];

/**
 * /sort. `?room=<id>` starts it in one room, `?area=` with the spot filled in, and `?again=<id>` in
 * the spot of an earlier sort, on the last page before the clock (`startedPlaces` in core).
 */
export function SortScreen() {
  const { room, area, again } = useLocalSearchParams<{
    room?: string;
    area?: string;
    again?: string;
  }>();
  const fresh = () => {
    const data = store.getData();
    const roomId = room && data.rooms[room] ? room : null;
    return newSortDraft(data, now(), randomUUID(), { roomId, area: area ?? "", again });
  };
  const [kept] = useState(keptSession);
  // Still counting means the phone closed the app while they were sorting: straight back to it.
  const [draft, setDraft] = useState(() =>
    !kept ? fresh() : isCounting(kept.timer, now()) ? kept : null,
  );

  return (
    <>
      {draft ? (
        <Session first={draft} home={room ? `/room/${room}` : "/"} />
      ) : kept ? (
        <Resume
          draft={kept}
          onCarryOn={() => setDraft(sortResume(kept, now()))}
          onAnother={() => {
            void commit(putDownSort(store.getData()));
            setDraft(fresh());
          }}
        />
      ) : null}
    </>
  );
}

/** The one left half-way. If its time was never stopped, it stops where the app was last seen. */
function keptSession(): SortDraft | null {
  const data = store.getData();
  const draft = draftOf<SortDraft>(data, "sort");
  if (!draft || isCounting(draft.timer, now())) return draft;
  return { ...draft, timer: stopTimer(draft.timer, data.drafts.sort!.updatedAt) };
}

/** `home` is where closing it leads after a reload, when there is nothing to go back to. */
function Session({ first, home }: { first: SortDraft; home: Href }) {
  const router = useRouter();
  const today = useToday();
  const leave = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace(home)),
    [router, home],
  );
  const session = useSortSession(first, leave);
  const [closing, setClosing] = useState(false);
  const { draft, move } = session.step;
  const step = sortStep(draft);
  const { Body, buttons } = STEPS[step];

  const sorted = useSorted(draft.timer);
  useScreenOn(draft.timer.startedAt !== null);
  const reached = step === "sorting" && sorted >= draft.minutes * MINUTE_MS;
  const { title: ended, help: orGoOn } = sortWords.sorting.timeReached;
  useTimeUp(reached, `${ended(draft.minutes)}. ${orGoOn}`);

  const room = draft.roomId ? store.getData().rooms[draft.roomId]?.name : undefined;
  const heading: { title: string; help?: string } =
    step === "done"
      ? { title: finishOf(draft, today).title }
      : reached
        ? { title: ended(draft.minutes), help: orGoOn }
        : sortWords[step];

  return (
    <>
      <Flow
        step={step}
        progress={sortProgress(draft)}
        onBack={step === "area" ? undefined : () => move(sortBack)}
        onClose={() => (session.asksBeforeClosing() ? setClosing(true) : session.close())}
        above={step === "done" ? <FinishArt /> : undefined}
        over={NAMED.includes(step) ? placeName(draft, room) || undefined : undefined}
        title={heading.title}
        help={heading.help}
        {...buttons(session.step)}
      >
        <Body {...session.step} />
      </Flow>
      <LeaveSheet
        open={closing}
        onStay={() => setClosing(false)}
        onKeep={session.keepAndLeave}
        onDrop={session.dropAndLeave}
      />
    </>
  );
}
