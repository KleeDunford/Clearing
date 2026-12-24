import {
  draftOf,
  newSortDraft,
  putDownSort,
  sortBack,
  sortMinutes,
  sortNotice,
  sortProgress,
  sortResume,
  sortStep,
  timerNow,
} from "@clearing/core";
import type { DateKey, Id, SortDraft, SortStep } from "@clearing/core";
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
    !kept ? fresh() : kept.timer.startedAt !== null ? kept : null,
  );

  return (
    <>
      {draft ? (
        <Session
          key={draft.id}
          first={draft}
          home={room ? `/room/${room}` : "/"}
          onAnother={(roomId) =>
            setDraft(newSortDraft(store.getData(), now(), randomUUID(), { roomId }))
          }
        />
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
  return draft && { ...draft, timer: timerNow(draft.timer, data.drafts.sort!.updatedAt, now()) };
}

/** The title of a step, and the line under it. */
function headingOf(
  draft: SortDraft,
  notice: StepProps["notice"],
  today: DateKey,
): { title: string; help?: string } {
  const { sorting, notes } = sortWords;
  const step = sortStep(draft);
  if (step === "done") return { title: finishOf(draft, today).title };
  if (step === "notes") return { ...notes, help: draft.roomId ? notes.help : notes.helpNoRoom };
  if (step !== "sorting" || !notice) return sortWords[step];
  return notice === "hour"
    ? sorting.hourIn
    : { ...sorting.timeReached, title: sorting.timeReached.title(sortMinutes(draft)) };
}

/** `home` is where closing it leads after a reload, when there is nothing to go back to. */
function Session({
  first,
  home,
  onAnother,
}: {
  first: SortDraft;
  home: Href;
  onAnother: (roomId: Id | null) => void;
}) {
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
  const notice = step === "sorting" ? sortNotice(draft, sorted) : null;
  const props: StepProps = { ...session.step, notice, another: () => onAnother(draft.roomId) };
  const { title, help } = headingOf(draft, notice, today);
  useTimeUp(notice, `${title}. ${help}`);

  const name = placeName(draft, store.getData().rooms[draft.roomId ?? ""]?.name);
  const over =
    step === "guess"
      ? sortWords.guess.over(name, draft.minutes)
      : step === "sorting"
        ? name || undefined
        : undefined;

  return (
    <>
      <Flow
        step={step}
        progress={sortProgress(draft)}
        onBack={step === "area" ? undefined : () => move(sortBack)}
        onClose={() => (session.asksBeforeClosing() ? setClosing(true) : session.close())}
        above={step === "done" ? <FinishArt draft={draft} /> : undefined}
        over={over}
        title={title}
        help={help}
        {...buttons(props)}
      >
        <Body {...props} />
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
