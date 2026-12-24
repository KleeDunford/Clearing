import {
  outcomeOptions,
  pauseHelpWords,
  pauseStepWords,
  pauseWords,
  tripWords,
} from "@clearing/content/pause";
import { answersOf, canWaitUntil, pauseHelp, pauseVerdict, waitingAt } from "@clearing/core";
import type { PauseHelp, PauseOutcome } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Field, Group, T, Taped, useReveal, Written } from "@/components";
import { Enter } from "@/components/motion";
import { store, useNow, useToday } from "@/data";
import { space } from "@/theme";
import { HopeNote } from "../../reframes/hope-note";
import type { StepProps } from "../flow";
import { Lines } from "../lines";
import { WaitDay } from "../wait-day";

/** What they said, something of theirs, and three answers of the same size, colour and weight. */
export function ChoiceStep({ draft, set }: StepProps) {
  const [now, today] = [useNow(), useToday()];
  const words = pauseStepWords(draft.length).choice;
  // Read once: a hope they take away here stays in its place, to be put back.
  const [theirs] = useState(() => pauseHelp(store.getData(), draft, today));
  const waiting = draft.outcome === "waiting";
  const time = canWaitUntil(draft.waitUntil, today)
    ? { waitUntil: draft.waitUntil, waitFrom: draft.waitFrom }
    : null;
  const whichDay = useReveal(waiting);
  const choose = (outcome: PauseOutcome) => {
    const { days, suggested } = waitingAt(store.getData(), draft.place, now);
    const { waitUntil, waitFrom } = time ??
      days.find((d) => d.day === suggested) ?? { waitUntil: null, waitFrom: null };
    set({ outcome, waitUntil, waitFrom });
  };
  return (
    <>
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
        options={outcomeOptions(draft.length)}
        value={draft.outcome}
        onChange={choose}
      />
      {waiting ? (
        <Enter style={styles.waiting}>
          <View ref={whichDay}>
            <WaitDay place={draft.place} value={time} onChange={set} />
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

/** Everything they answered, also what points the other way. The title says what it adds up to. */
function Answers({ draft }: Pick<StepProps, "draft">) {
  const verdict = pauseVerdict(draft);
  if (!verdict) return null;
  const words = pauseWords.verdict;
  const said = verdict.reasons.map((r) => words.reasons[r]);
  const unsure = Object.values(answersOf(draft)).includes("unsure");
  return (
    <Group label={words.reasonsLabel}>
      <Lines lines={unsure ? [...said, words.unsure] : said} />
    </Group>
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
  theirs: { gap: space.m },
  paper: { padding: space.l, gap: space.xs },
});
