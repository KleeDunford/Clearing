import {
  outcomeOptions,
  pauseHelpWords,
  pauseStepWords,
  pauseWords,
  tripWords,
} from "@clearing/content/pause";
import { canWaitUntil, isOnline, pauseHelp, pauseVerdict, waitingAt } from "@clearing/core";
import type { PauseHelp, PauseOutcome } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Field, Group, T, Taped, useReveal, Written } from "@/components";
import { Glass } from "@/components/art/glass";
import { Enter } from "@/components/motion";
import { store, useData, useNow, useToday } from "@/data";
import { space, useDrawing } from "@/theme";
import { HopeNote } from "../../reframes/hope-note";
import type { StepProps } from "../flow";
import { Lines } from "../lines";
import { TheThing } from "../the-thing";
import { WaitDay } from "../wait-day";

/** What they said, something of theirs, and three answers of the same size, colour and weight. */
export function ChoiceStep({ draft, set }: StepProps) {
  const [data, now, today] = [useData(), useNow(), useToday()];
  const words = pauseStepWords(draft.length).choice;
  // Read once: a hope they take away here stays in its place, to be put back.
  const [theirs] = useState(() => pauseHelp(store.getData(), draft, today));
  const waiting = draft.outcome === "waiting";
  const online = isOnline(data, draft);
  // Taken to be online: the cart is still there tomorrow.
  const place = online ? "online" : draft.place;
  const time = canWaitUntil(draft.waitUntil, today)
    ? { waitUntil: draft.waitUntil, waitFrom: draft.waitFrom }
    : null;
  const whichDay = useReveal(waiting);
  const choose = (outcome: PauseOutcome) => {
    const { days, suggested } = waitingAt(store.getData(), place, now);
    const { waitUntil, waitFrom } = time ??
      days.find((d) => d.day === suggested) ?? { waitUntil: null, waitFrom: null };
    set({ outcome, waitUntil, waitFrom });
  };
  return (
    <>
      {draft.length === "trip" ? null : <TheThing {...draft} />}
      <TwoGlasses draft={draft} />
      <Answers draft={draft} />
      {theirs.length ? (
        <View style={styles.theirs}>
          {theirs.map((help) => (
            <TheirWords key={help.kind} help={help} />
          ))}
        </View>
      ) : null}
      <ChoiceList
        label={words.label}
        options={outcomeOptions(draft.length, online)}
        value={draft.outcome}
        onChange={choose}
      />
      {waiting ? (
        <Enter style={styles.waiting}>
          <View ref={whichDay}>
            <WaitDay place={place} value={time} onChange={set} />
          </View>
          {/* Standing at the curb, nobody writes themselves a note. */}
          {draft.length === "full" ? (
            <Field
              label={words.noteLabel}
              placeholder={words.notePlaceholder}
              value={draft.messageToSelf}
              onChangeText={(messageToSelf) => set({ messageToSelf })}
              maxLength={200}
              multiline
            />
          ) : null}
        </Enter>
      ) : null}
      {draft.length === "trip" ? (
        <Field
          label={tripWords.choice.itemLabel}
          value={draft.item}
          onChangeText={(item) => set({ item })}
          maxLength={80}
          returnKeyType="done"
        />
      ) : null}
    </>
  );
}

/**
 * Under a title that says which way their answers lean, the ones that do. Where they don't, all of
 * them. Once they have thought a bit longer they have read this.
 */
function Answers({ draft }: Pick<StepProps, "draft">) {
  const weighed = draft.talk ? null : pauseVerdict(draft);
  if (!weighed?.reasons.length) return null;
  const { reasons, becauseLabel, reasonsLabel } = pauseWords.verdict;
  return (
    <Group label={weighed.verdict === "between" ? reasonsLabel : becauseLabel}>
      <Lines lines={weighed.reasons.map((r) => reasons[r])} />
    </Group>
  );
}

/** How strong the pull was, and how strong it is now that they have given it time. */
function TwoGlasses({ draft }: Pick<StepProps, "draft">) {
  const { spot } = useDrawing();
  const { urgeBefore, urgeAfter, trail } = draft;
  // Only for somebody who has just sat it out: an answer from before they went back stays out of it.
  if (urgeBefore === null || urgeAfter === null || !trail.includes("urgeAgain")) return null;
  const { before, now: after, eased } = pauseWords.urgeAgain;
  const glass = (label: string, level: number, seed: number) => (
    <View accessible accessibilityLabel={`${label}: ${level}`} style={styles.glass}>
      <Glass level={level} height={spot} seed={seed} />
      <T as="small" tone="inkSoft">
        {label}
      </T>
      <T as="heading" accessibilityRole={undefined}>
        {level}
      </T>
    </View>
  );
  return (
    <View style={styles.pull}>
      <View style={styles.glasses}>
        {glass(before, urgeBefore, 3)}
        {glass(after, urgeAfter, 11)}
      </View>
      {urgeAfter < urgeBefore ? <T>{eased}</T> : null}
    </View>
  );
}

/** What they wrote is on a piece of paper, in their hand. What they answered is one plain line. */
function TheirWords({ help }: { help: PauseHelp }) {
  const words = pauseHelpWords(help);
  if ("line" in words) return <T>{words.line}</T>;
  return (
    <Taped tape={false} tilt={-0.6} style={styles.paper}>
      {help.kind === "hope" ? (
        <HopeNote />
      ) : help.kind === "purpose" ? (
        <HopeNote room={{ id: help.roomId, name: help.room }} />
      ) : (
        <>
          <T as="small" tone="inkSoft">
            {words.label}
          </T>
          <Written>{`“${words.own}”`}</Written>
        </>
      )}
    </Taped>
  );
}

const styles = StyleSheet.create({
  waiting: { gap: space.xl, paddingTop: space.s },
  pull: { gap: space.m },
  glasses: { flexDirection: "row", gap: space.xl },
  glass: { alignItems: "center" },
  theirs: { gap: space.m },
  paper: { padding: space.l, gap: space.xs },
});
