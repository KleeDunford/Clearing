import { answerLabels, pauseWords, toOptions } from "@clearing/content/pause";
import { questionsLeft, roomInFocus } from "@clearing/core";
import type { PauseAnswer, PauseQuestionId } from "@clearing/core";
import { useState } from "react";
import { Chips, Field, Group, Groups } from "@/components";
import { useData } from "@/data";
import type { StepProps } from "../flow";

const { ask: asks, helpsPurpose } = pauseWords.questions;
const { spotLabel, spotPlaceholder } = pauseWords.spot;

/** The rest of what is worth asking, all on one page. Each can stay blank. */
export function QuestionsStep({ draft, set }: StepProps) {
  const room = roomInFocus(useData());
  // Kept here too, so changing the answer and changing it back loses nothing.
  const [spot, setSpot] = useState(draft.homeSpot);
  // With no room yet, "does it help with your room" has nothing to be about.
  const left = questionsLeft(draft).filter((q) => q !== "helpsGoal" || room);
  const hasSpot = draft.answers.whereLive === "yes";
  const answer = (q: PauseQuestionId, said: PauseAnswer | undefined) => {
    const { [q]: _, ...rest } = draft.answers;
    set({
      answers: said ? { ...rest, [q]: said } : rest,
      ...(q === "whereLive" ? { homeSpot: said === "yes" ? spot : "" } : null),
    });
  };
  const ask = (q: PauseQuestionId) => {
    const label = q === "helpsGoal" && room?.purpose ? helpsPurpose(room.purpose) : asks[q];
    return (
      <Group key={q} label={label}>
        <Chips
          single
          label={label}
          options={toOptions(answerLabels)}
          value={draft.answers[q] ? [draft.answers[q]] : []}
          onChange={([said]) => answer(q, said)}
        />
      </Group>
    );
  };
  // Naming the spot is asked only once there is one.
  const which = hasSpot ? (
    <Field
      key="which"
      label={spotLabel}
      placeholder={spotPlaceholder}
      value={spot}
      onChangeText={(text) => {
        setSpot(text);
        set({ homeSpot: text });
      }}
      maxLength={120}
      returnKeyType="done"
    />
  ) : null;
  return (
    <Groups>
      {left.includes("whereLive") ? null : which}
      {left.flatMap((q) =>
        q === "whereLive" ? [ask(q), which, hasSpot ? ask("replacesLost") : null] : [ask(q)],
      )}
    </Groups>
  );
}
