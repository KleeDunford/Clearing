import { answerLabels, pauseWords, toOptions } from "@clearing/content/pause";
import { PAUSE_QUESTIONS, roomInFocus } from "@clearing/core";
import type { PauseQuestionId } from "@clearing/core";
import { Chips, Group, Groups } from "@/components";
import { useData } from "@/data";
import type { StepProps } from "../flow";

const words = pauseWords.questions;

export function QuestionsStep({ draft, set }: StepProps) {
  const room = roomInFocus(useData());
  // With no room yet, "does it help with your room" has nothing to be about.
  const asked = PAUSE_QUESTIONS.filter((q) => q !== "helpsGoal" || room);
  const ask = (q: PauseQuestionId) =>
    q === "helpsGoal" && room?.purpose ? words.helpsPurpose(room.purpose) : words.ask[q];
  return (
    <Groups>
      {asked.map((q) => (
        <Group key={q} label={ask(q)}>
          <Chips
            single
            label={ask(q)}
            options={toOptions(answerLabels)}
            value={draft.answers[q] ? [draft.answers[q]] : []}
            onChange={([answer]) => {
              const { [q]: _, ...rest } = draft.answers;
              set({ answers: answer ? { ...rest, [q]: answer } : rest });
            }}
          />
        </Group>
      ))}
    </Groups>
  );
}
