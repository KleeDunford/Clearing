import { today as words } from "@clearing/content/today";
import { answerLetGo, put } from "@clearing/core";
import type { Id, SortSession } from "@clearing/core";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";

type Answer = Parameters<typeof answerLetGo>[2];
export type AnswerLetGo = (sortId: Id, answer: Answer) => void;
/** Asked as the main thing, or in the quieter list. What it says back appears in the same spot. */
type Place = "main" | "list";

/** "Has your let-go pile left?" is answered right here. The last answer can be taken back. */
export function useLetGo() {
  const [last, setLast] = useState<{ before: SortSession; answer: Answer; place: Place } | null>(
    null,
  );
  // The next pile's question comes up under the same finger.
  useChanged(last);
  // Leaving Today is long enough to be sure.
  useFocusEffect(useCallback(() => () => setLast(null), []));
  const answerIn =
    (place: Place): AnswerLetGo =>
    (sortId, answer) => {
      const data = store.getData();
      const before = data.sorts[sortId];
      if (!before) return;
      void commit(answerLetGo(data, sortId, answer, now()));
      setLast({ before, answer, place });
    };
  const undo = () => {
    if (last) void commit([put("sorts", { ...last.before, updatedAt: now() })]);
    setLast(null);
  };
  const said = (place: Place) =>
    last?.place === place ? <LetGoSaid said={words.letGo.said[last.answer]} onUndo={undo} /> : null;
  return { answerIn, said };
}

const ANSWERS = ["left", "tomorrow", "kept"] as const;

/** Three answers that look alike: none of them is the one to give. */
export function LetGoAnswers({ sortId, onAnswer }: { sortId: Id; onAnswer: AnswerLetGo }) {
  return (
    <View style={styles.answers}>
      {ANSWERS.map((answer) => (
        <Button
          key={answer}
          label={words.letGo[answer]}
          kind="secondary"
          onPress={() => onAnswer(sortId, answer)}
        />
      ))}
    </View>
  );
}

function LetGoSaid({ said, onUndo }: { said: string; onUndo: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.said}>
      <T style={styles.words}>{said}</T>
      <Button kind="quiet" label={words.letGo.undo} onPress={onUndo} />
    </View>
  );
}

const styles = StyleSheet.create({
  answers: { gap: space.s },
  // The button brings enough air of its own.
  said: { flexDirection: "row", alignItems: "center", gap: space.s, marginVertical: -space.m },
  words: { flex: 1 },
});
