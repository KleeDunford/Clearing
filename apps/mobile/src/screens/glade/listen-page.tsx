import {
  answerText,
  glade,
  offerText,
  thankYouNote,
  thingWords,
  visitorWords,
  visitText,
} from "@clearing/content/glade";
import { kitWords } from "@clearing/content/kit";
import { gladeOf, markVisitSeen, openOffer, respondToOffer, VISITORS } from "@clearing/core";
import type { OfferAnswer, OpenOffer, ThingId, Visit, VisitorId } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, T } from "@/components";
import { Settle, StepSwap } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { size, space, useTheme } from "@/theme";
import { isThing, isVisitor, Thing, VisitorPortrait } from "./art/characters";
import { BookPage } from "./parts/book-page";
import { pagesOf } from "./parts/pages";
import { Given, PassOnTo } from "./parts/pass-on";
import { Aside, Prose, Rule } from "./parts/prose";
import { ThingList } from "./parts/thing-list";

type Step =
  | { at: "words"; page: number }
  | { at: "offer" }
  | { at: "which" }
  | { at: "who"; thingId: ThingId }
  | { at: "given"; thingId: ThingId; to: VisitorId }
  | { at: "answered"; offer: OpenOffer; answer: OfferAnswer };

const START: Step = { at: "words", page: 0 };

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
  const [place, setPlace] = useState({ visitId: first, step: START, back: false });
  const visit = data.visits[place.visitId];
  if (!visit || !isVisitor(visit.visitorId)) return null;

  const { step } = place;
  const id = visit.visitorId;
  const words = visitorWords(id);
  const pages = pagesOf(visitText(visit), room.fits);
  const offer = openOffer(data, visit);
  const next = waiting.find((other) => other !== visit.id);
  const nextVisitor = here.find((v) => v.id === next)?.visitorId;
  const lastPage = step.at === "words" && step.page >= pages.length - 1;

  const go = (to: Step, back = false) => setPlace({ ...place, step: to, back });
  /** The visit is read once its last page is left, whichever way they leave it. */
  const heard = () => void commit(markVisitSeen(store.getData(), [visit.id], now()));
  const close = () => {
    if (lastPage) heard();
    onClose();
  };
  const answer = (given: OfferAnswer) => {
    if (!offer) return;
    const note = given === "passOn" ? thankYouNote(id, offer.thingId) : "";
    void commit(respondToOffer(store.getData(), visit.id, given, now(), note));
    go({ at: "answered", offer, answer: given });
  };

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
          onPress={() => {
            if (lastPage) heard();
            setPlace({ visitId: next, step: START, back: false });
          }}
        />
        <Button kind="quiet" label={glade.visitors.done} onPress={close} />
      </>
    ) : (
      <Button label={glade.visitors.done} onPress={close} />
    );

  const footers: Record<Step["at"], React.ReactNode> = {
    words:
      step.at === "words" && !lastPage ? (
        <Button
          label={glade.visitors.next}
          onPress={() => go({ at: "words", page: step.page + 1 })}
        />
      ) : offer ? (
        <Button
          label={glade.visitors.next}
          onPress={() => {
            heard();
            go({ at: "offer" });
          }}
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

  const story = visit.line === undefined && visit.chapter < VISITORS[id].chapters;
  return (
    <BookPage open={open} onClose={close} onBack={before[step.at]} footer={footers[step.at]}>
      <StepSwap stepKey={visit.id}>
        <View style={styles.head}>
          <VisitorPortrait id={id} size={room.portrait} />
          <View>
            <T as="title" center>
              {words.name}
            </T>
            <Aside center>
              {story
                ? `${words.title} · ${glade.stories.part(visit.chapter + 1)}`
                : words.character}
            </Aside>
          </View>
          <Rule />
        </View>
        <StepSwap
          stepKey={step.at === "words" ? `words ${step.page}` : step.at}
          direction={place.back ? "back" : "forward"}
        >
          {step.at === "words" && <Prose>{pages[Math.min(step.page, pages.length - 1)]!}</Prose>}
          {step.at === "offer" && offer && (
            <>
              <Prose>{offerText(id, offer.kind, offer.thingId)}</Prose>
              <TheThing id={offer.thingId} />
              {offer.needsSpot && <T tone="inkSoft">{glade.offers.needsSpot}</T>}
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
                onGiven={(to) => go({ at: "given", thingId: step.thingId, to })}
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

function TheThing({ id }: { id: ThingId }) {
  const { isDark } = useTheme();
  if (!isThing(id)) return null;
  return (
    <View style={styles.thing} accessibilityLabel={thingWords(id).the}>
      <Thing id={id} size={132} dim={isDark} lit={isDark} />
    </View>
  );
}

/** How big the portrait is on this screen, and about how many letters fit under it. */
function useRoom() {
  const { width, height } = useWindowDimensions();
  const { textScale } = useTheme();
  const insets = useSafeAreaInsets();
  const portrait = Math.round(Math.max(104, Math.min(184, height * 0.2)));
  const line = 35 * textScale;
  const taken = insets.top + insets.bottom + 56 + portrait + 76 * textScale + 72 + 112;
  const lines = Math.floor((height - taken) / line);
  const letters = (Math.min(width - 2 * space.xl, size.page) / (22 * textScale)) * 2.05;
  return { portrait, fits: Math.max(190, lines * letters) };
}

const styles = StyleSheet.create({
  head: { alignItems: "center", gap: space.m },
  thing: { alignSelf: "center" },
});
