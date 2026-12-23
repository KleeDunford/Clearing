import {
  answerText,
  glade,
  offerText,
  thankYouNote,
  visitorWords,
  visitText,
} from "@clearing/content/glade";
import { kitWords } from "@clearing/content/kit";
import { gladeOf, markVisitSeen, openOffer, respondToOffer, VISITORS } from "@clearing/core";
import type { Data, OfferAnswer, OpenOffer, ThingId, Visit, VisitorId } from "@clearing/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { Button, T } from "@/components";
import { Settle, StepSwap } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { isVisitor } from "./art/characters";
import { BookPage } from "./parts/book-page";
import { pagesOf } from "./parts/pages";
import { Given, PassOnTo } from "./parts/pass-on";
import { Prose } from "./parts/prose";
import { TheThing } from "./parts/the-thing";
import { ThingList } from "./parts/thing-list";
import { useRoom } from "./parts/use-room";
import { useSteady } from "./parts/use-steady";
import { VisitorHead } from "./parts/visitor-head";

type Step =
  | { at: "words"; page: number }
  | { at: "offer" }
  | { at: "which" }
  | { at: "who"; thingId: ThingId }
  | { at: "given"; thingId: ThingId; to: VisitorId }
  | { at: "answered"; offer: OpenOffer; answer: OfferAnswer };

/** Somebody who has been listened to but not answered goes back to their question. */
const start = (data: Data, visitId: string): Step => {
  const visit = data.visits[visitId];
  return visit?.seenAt && openOffer(data, visit) ? { at: "offer" } : { at: "words", page: 0 };
};

export interface ListenPageProps {
  open: boolean;
  /** Whoever is listened to first. */
  first: string;
  here: readonly Visit[];
  /** Visits with something still to say or to ask. */
  waiting: readonly string[];
  onClose: () => void;
}

/** One visitor, and what they have to say tonight. A question, if they have one, comes after. */
export function ListenPage({ open, first, here, waiting, onClose }: ListenPageProps) {
  const data = useData();
  const room = useRoom();
  const steady = useSteady();
  const [place, setPlace] = useState(() => ({
    visitId: first,
    step: start(data, first),
    back: false,
  }));
  const visit = data.visits[place.visitId];
  if (!visit || !isVisitor(visit.visitorId)) return null;

  const id = visit.visitorId;
  const words = visitorWords(id);
  const offer = openOffer(data, visit);
  const next = waiting.find((other) => other !== visit.id);
  const nextVisitor = here.find((v) => v.id === next)?.visitorId;
  const pages = pagesOf(visitText(visit), room.fits(next && !offer && !room.tight ? 2 : 1));
  // Another device can settle a question while it is being asked. Then there is the story again.
  const step: Step =
    !offer && ["offer", "which", "who"].includes(place.step.at)
      ? { at: "words", page: pages.length - 1 }
      : place.step;
  const lastPage = step.at === "words" && step.page >= pages.length - 1;

  const move = (to: Step, back = false) => setPlace({ ...place, step: to, back });
  const go = (to: Step, back = false) => steady(() => move(to, back));
  /** The visit is read once its last page is left, whichever way they leave it. */
  const heard = () => void commit(markVisitSeen(store.getData(), [visit.id], now()));
  const close = () => {
    if (lastPage) heard();
    onClose();
  };
  const answer = (given: OfferAnswer) =>
    steady(() => {
      if (!offer) return;
      const note = given === "passOn" ? thankYouNote(id, offer.thingId) : "";
      void commit(respondToOffer(store.getData(), visit.id, given, now(), note));
      move({ at: "answered", offer, answer: given });
    });

  const before: Partial<Record<Step["at"], () => void>> = {
    words:
      step.at === "words" && step.page > 0
        ? () => go({ at: "words", page: step.page - 1 }, true)
        : undefined,
    offer: () => go({ at: "words", page: pages.length - 1 }, true),
    which: () => go({ at: "offer" }, true),
    who: () => go({ at: "which" }, true),
  };

  const leave =
    nextVisitor && next ? (
      <>
        <Button
          label={glade.visitors.listen(nextVisitor)}
          onPress={() =>
            steady(() => {
              if (lastPage) heard();
              setPlace({ visitId: next, step: start(data, next), back: false });
            })
          }
        />
        {/* Where there is no room for both, the X does this. */}
        {!room.tight && (
          <Button kind="quiet" label={glade.visitors.done} onPress={() => steady(close)} />
        )}
      </>
    ) : (
      <Button label={glade.visitors.done} onPress={() => steady(close)} />
    );

  const footers: Record<Step["at"], ReactNode> = {
    words:
      step.at === "words" && !lastPage ? (
        <Button
          label={glade.visitors.next}
          onPress={() => go({ at: "words", page: step.page + 1 })}
        />
      ) : offer ? (
        <Button
          label={glade.visitors.next}
          onPress={() =>
            steady(() => {
              heard();
              move({ at: "offer" });
            })
          }
        />
      ) : (
        leave
      ),
    // Yes and no look the same, because they are.
    offer: offer && (
      <>
        {offer.needsSpot ? (
          <Button kind="secondary" label={glade.passOn.start} onPress={() => go({ at: "which" })} />
        ) : (
          <Button
            kind="secondary"
            label={offer.kind === "gives" ? glade.offers.accept : glade.offers.passOn}
            onPress={() => answer(offer.kind === "gives" ? "accept" : "passOn")}
          />
        )}
        <Button
          kind="secondary"
          label={offer.kind === "gives" ? glade.offers.decline : glade.offers.keep}
          onPress={() => answer("decline")}
        />
      </>
    ),
    which: (
      <Button kind="secondary" label={kitWords.goBack} onPress={() => go({ at: "offer" }, true)} />
    ),
    who: (
      <Button
        kind="secondary"
        label={glade.passOn.cancel}
        onPress={() => go({ at: "offer" }, true)}
      />
    ),
    given: <Button label={glade.visitors.next} onPress={() => go({ at: "offer" })} />,
    answered: leave,
  };

  // Something can be given to somebody else who is here, and then it is their turn to speak.
  const speaker = step.at === "given" && isVisitor(step.to) ? step.to : id;
  const asks = step.at === "offer";
  const story = visit.line === undefined && visit.chapter < VISITORS[id].chapters;
  const about =
    speaker === id && story
      ? [words.title, glade.stories.part(visit.chapter + 1)]
      : [visitorWords(speaker).character];
  return (
    <BookPage open={open} onClose={close} onBack={before[step.at]} footer={footers[step.at]}>
      <StepSwap stepKey={visit.id}>
        <VisitorHead
          id={speaker}
          lines={room.tight ? about.slice(1) : about}
          portrait={room.portrait}
          compact={room.small || ["which", "who"].includes(step.at) || (asks && offer?.needsSpot)}
        />
        <StepSwap
          stepKey={step.at === "words" ? `words ${step.page}` : step.at}
          direction={place.back ? "back" : "forward"}
        >
          {step.at === "words" && <Prose>{pages[Math.min(step.page, pages.length - 1)]!}</Prose>}
          {step.at === "offer" && offer && (
            <>
              <Prose>{offerText(id, offer.kind, offer.thingId)}</Prose>
              {offer.needsSpot && <T tone="inkSoft">{glade.offers.needsSpot}</T>}
              <TheThing id={offer.thingId} />
            </>
          )}
          {step.at === "which" && (
            <ThingList
              title={glade.passOn.which}
              things={gladeOf(data).spots.flatMap((s) => s ?? [])}
              onPick={(thingId) => go({ at: "who", thingId })}
            />
          )}
          {step.at === "who" && (
            <>
              <T as="heading">{glade.passOn.title(step.thingId)}</T>
              <PassOnTo
                thingId={step.thingId}
                here={here}
                steady={steady}
                onGiven={(to) => move({ at: "given", thingId: step.thingId, to })}
              />
            </>
          )}
          {step.at === "given" && <Given visitorId={step.to} thingId={step.thingId} />}
          {step.at === "answered" && (
            <>
              <Prose>{answerText(id, step.offer.kind, step.answer)}</Prose>
              <T tone="inkSoft">{outcome(step.offer, step.answer)}</T>
              <Settle>
                <TheThing id={step.offer.thingId} />
              </Settle>
            </>
          )}
        </StepSwap>
      </StepSwap>
    </BookPage>
  );
}

function outcome({ kind, thingId }: OpenOffer, answer: OfferAnswer): string {
  if (answer === "accept") return glade.offers.accepted(thingId);
  if (answer === "passOn") return glade.offers.passedOn(thingId);
  return kind === "gives" ? glade.offers.declined : glade.offers.kept(thingId);
}
