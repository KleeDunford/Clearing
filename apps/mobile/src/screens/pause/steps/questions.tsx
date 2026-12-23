import { answerLabels, pauseWords, toOptions } from "@clearing/content/pause";
import { PAUSE_QUESTIONS, roomInFocus } from "@clearing/core";
import type { PauseQuestionId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Chips } from "@/components";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";
import { Ask } from "../ask";
import type { StepProps } from "../flow";

const words = pauseWords.questions;

export function QuestionsStep({ draft, set }: StepProps) {
  const { color } = useTheme();
  const room = roomInFocus(useData());
  // With no room yet, "does it help with your room" has nothing to be about.
  const asked = PAUSE_QUESTIONS.filter((q) => q !== "helpsGoal" || room);
  const ask = (q: PauseQuestionId) =>
    q === "helpsGoal" && room?.purpose ? words.helpsPurpose(room.purpose) : words.ask[q];
  return (
    <View>
      {asked.map((q, i) => (
        <View
          key={q}
          style={[styles.question, i > 0 && styles.next, i > 0 && { borderTopColor: color.line }]}
        >
          <Ask label={ask(q)}>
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
          </Ask>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  question: { paddingVertical: space.l + 2 },
  next: { borderTopWidth: 1 },
});
