import { outcomeOptions, pauseStepWords, tripWords } from "@clearing/content/pause";
import type { pauseHelpWords } from "@clearing/content/pause";
import { canWaitUntil, waitDates, waitingAt } from "@clearing/core";
import type { PauseOutcome } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Field, T, Taped, useReveal, Written } from "@/components";
import { Enter } from "@/components/motion";
import { useToday } from "@/data";
import { space } from "@/theme";
import type { StepProps } from "../flow";
import { WaitDay } from "../wait-day";

type Theirs = ReturnType<typeof pauseHelpWords>;

/** Three answers of the same size, colour and weight. Waiting also needs a day. */
export function ChoiceStep({ draft, set, theirs }: StepProps & { theirs: readonly Theirs[] }) {
  const today = useToday();
  const words = pauseStepWords(draft.length).choice;
  const { days, suggested, mayBeGone } = waitingAt(draft.place);
  const waitUntil = canWaitUntil(draft.waitUntil, today) ? draft.waitUntil : null;
  const whichDay = useReveal(draft.outcome === "waiting");
  const choose = (outcome: PauseOutcome) =>
    set({ outcome, waitUntil: waitUntil ?? (suggested && waitDates(today)[suggested]) });
  return (
    <>
      {theirs.length ? <TheirWords theirs={theirs} /> : null}
      <ChoiceList
        label={words.label}
        options={outcomeOptions(draft.length, mayBeGone)}
        value={draft.outcome}
        onChange={choose}
      />
      {draft.outcome === "waiting" ? (
        <Enter style={styles.waiting}>
          <View ref={whichDay}>
            <WaitDay
              days={days}
              today={today}
              value={waitUntil}
              onChange={(date) => set({ waitUntil: date })}
            />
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

/** What they wrote is on a piece of paper, in their hand. What they answered is one plain line. */
function TheirWords({ theirs }: { theirs: readonly Theirs[] }) {
  return (
    <View style={styles.theirs}>
      {theirs.map((one) =>
        "own" in one ? (
          <Taped key={one.label} tape={false} tilt={-0.6} style={styles.paper}>
            <T as="small" tone="inkSoft">
              {one.label}
            </T>
            <Written>{`“${one.own}”`}</Written>
          </Taped>
        ) : (
          <T key={one.line}>{one.line}</T>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: { gap: space.xl, paddingTop: space.s },
  theirs: { gap: space.m },
  paper: { padding: space.l, gap: space.xs },
});
