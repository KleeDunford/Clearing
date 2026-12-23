import { outcomeOptions, pauseStepWords, tripWords } from "@clearing/content/pause";
import { canAskOn, waitDates } from "@clearing/core";
import type { PauseOutcome } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Field, useReveal } from "@/components";
import { Enter } from "@/components/motion";
import { useToday } from "@/data";
import { space } from "@/theme";
import type { StepProps } from "../flow";
import { WaitDay } from "../wait-day";

/** Three answers of the same size, colour and weight. Waiting also needs a day. */
export function ChoiceStep({ draft, set }: StepProps) {
  const today = useToday();
  const words = pauseStepWords(draft.length).choice;
  const waitUntil = canAskOn(draft.waitUntil, today) ? draft.waitUntil : null;
  const whichDay = useReveal(draft.outcome === "waiting");
  const choose = (outcome: PauseOutcome) =>
    set({ outcome, waitUntil: waitUntil ?? waitDates(today).tomorrow });
  return (
    <>
      <ChoiceList
        label={words.label}
        options={outcomeOptions(draft.length)}
        value={draft.outcome}
        onChange={choose}
      />
      {draft.outcome === "waiting" ? (
        <Enter style={styles.waiting}>
          <View ref={whichDay}>
            <WaitDay
              today={today}
              value={waitUntil}
              onChange={(date) => set({ waitUntil: date })}
            />
          </View>
          <Field
            label={words.noteLabel}
            placeholder={words.notePlaceholder}
            value={draft.messageToSelf}
            onChangeText={(messageToSelf) => set({ messageToSelf })}
            maxLength={200}
            multiline
          />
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

const styles = StyleSheet.create({ waiting: { gap: space.xl, paddingTop: space.s } });
