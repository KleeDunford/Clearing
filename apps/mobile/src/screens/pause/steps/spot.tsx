import { pauseWords, toOptions } from "@clearing/content/pause";
import type { PauseAnswer } from "@clearing/core";
import { useState } from "react";
import { View } from "react-native";
import { ChoiceList, Field, useReveal } from "@/components";
import { Enter } from "@/components/motion";
import type { StepProps } from "../flow";

const words = pauseWords.spot;

/** Picturing the spot is the question. Naming it is asked only once there is one. */
export function SpotStep({ draft, set }: StepProps) {
  // Kept here too, so changing the answer and changing it back loses nothing.
  const [spot, setSpot] = useState(draft.homeSpot);
  const answer = draft.answers.whereLive ?? null;
  const named = useReveal(answer === "yes");
  const pick = (whereLive: PauseAnswer) =>
    set({
      answers: { ...draft.answers, whereLive },
      homeSpot: whereLive === "yes" ? spot : "",
    });
  return (
    <>
      <ChoiceList
        label={words.choiceLabel}
        options={toOptions(words.choices)}
        value={answer}
        onChange={pick}
      />
      <View ref={named}>
        {answer === "yes" ? (
          <Enter>
            <Field
              label={words.spotLabel}
              placeholder={words.spotPlaceholder}
              value={spot}
              onChangeText={(text) => {
                setSpot(text);
                set({ homeSpot: text });
              }}
              maxLength={120}
              returnKeyType="done"
            />
          </Enter>
        ) : null}
      </View>
    </>
  );
}
