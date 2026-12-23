import {
  draftOf,
  dropDraft,
  isCounting,
  newSortDraft,
  sortBack,
  sortProgress,
  sortResume,
  sortStep,
  stopTimer,
} from "@clearing/core";
import type { SortDraft, SortStep } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { randomUUID } from "expo-crypto";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import type { ComponentType } from "react";
import { Flow } from "@/components";
import { Steady } from "@/components/steady";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";
import { AfterFooter, AfterStep } from "./after";
import { AreaFooter, AreaStep } from "./area";
import { FinishArt, finishOf, FinishFooter, FinishStep } from "./finish";
import { GuessFooter, GuessStep } from "./guess";
import { LeaveSheet } from "./leave-sheet";
import { MaybeFooter, MaybeStep } from "./maybe-step";
import { NotesFooter, NotesStep, notesTitle } from "./notes";
import { PlanFooter, PlanStep } from "./plan";
import { Resume } from "./resume";
import { useSortSession } from "./session";
import type { StepProps } from "./session";
import { SortingFooter, SortingStep } from "./sorting";

const STEPS: Record<
  Exclude<SortStep, "done">,
  { Body: ComponentType<StepProps>; Footer: ComponentType<StepProps> }
> = {
  area: { Body: AreaStep, Footer: AreaFooter },
  guess: { Body: GuessStep, Footer: GuessFooter },
  sorting: { Body: SortingStep, Footer: SortingFooter },
  after: { Body: AfterStep, Footer: AfterFooter },
  notes: { Body: NotesStep, Footer: NotesFooter },
  plan: { Body: PlanStep, Footer: PlanFooter },
  maybe: { Body: MaybeStep, Footer: MaybeFooter },
};

/** /sort. `?room=<id>` starts it in one room, and `?area=` with the spot filled in. */
export function SortScreen() {
  const { room, area } = useLocalSearchParams<{ room?: string; area?: string }>();
  const fresh = () => {
    const data = store.getData();
    const roomId = room && data.rooms[room] ? room : null;
    return newSortDraft(data, now(), randomUUID(), { roomId, area: area ?? "" });
  };
  const [kept] = useState(keptSession);
  // Still counting means the phone closed the app while they were sorting: straight back to it.
  const [draft, setDraft] = useState(() =>
    !kept ? fresh() : isCounting(kept.timer, now()) ? kept : null,
  );

  return (
    <Steady on={draft ? "session" : "resume"}>
      {draft ? (
        <Session first={draft} />
      ) : kept ? (
        <Resume
          draft={kept}
          onCarryOn={() => setDraft(sortResume(kept, now()))}
          onStartOver={() => {
            void commit(dropDraft(store.getData(), "sort"));
            setDraft(fresh());
          }}
        />
      ) : null}
    </Steady>
  );
}

/** The one left half-way. If its time was never stopped, it stops where the app was last seen. */
function keptSession(): SortDraft | null {
  const data = store.getData();
  const draft = draftOf<SortDraft>(data, "sort");
  if (!draft || isCounting(draft.timer, now())) return draft;
  return { ...draft, timer: stopTimer(draft.timer, data.drafts.sort!.updatedAt) };
}

function Session({ first }: { first: SortDraft }) {
  const router = useRouter();
  const today = useToday();
  const leave = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace("/")),
    [router],
  );
  const session = useSortSession(first, leave);
  const [closing, setClosing] = useState(false);
  const { draft, move } = session.step;
  const step = sortStep(draft);
  const { Body, Footer } =
    step === "done" ? { Body: FinishStep, Footer: FinishFooter } : STEPS[step];
  const heading: { title: string; help?: string } =
    step === "done"
      ? { title: finishOf(draft, today).title }
      : step === "notes"
        ? { title: notesTitle(draft) }
        : sortWords[step];

  return (
    <Steady on={step}>
      {/* A swipe back would close the whole session, not go back one step. */}
      <Stack.Screen options={{ gestureEnabled: step === "area" || step === "done" }} />
      <Flow
        step={step}
        progress={sortProgress(draft)}
        onBack={step === "area" ? undefined : () => move(sortBack)}
        onClose={() => (session.asksBeforeClosing() ? setClosing(true) : session.close())}
        above={step === "done" ? <FinishArt /> : undefined}
        title={heading.title}
        help={heading.help}
        footer={<Footer {...session.step} />}
      >
        <Body {...session.step} />
      </Flow>
      <LeaveSheet
        open={closing}
        onStay={() => setClosing(false)}
        onKeep={session.keepAndLeave}
        onDrop={session.dropAndLeave}
      />
    </Steady>
  );
}
