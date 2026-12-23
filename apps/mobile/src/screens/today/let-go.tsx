import { today as words } from "@clearing/content/today";
import { answerLetGo, put } from "@clearing/core";
import type { Id, SortSession } from "@clearing/core";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T } from "@/components";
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

export function LetGoAnswers({
  sortId,
  onAnswer,
  main,
}: {
  sortId: Id;
  onAnswer: AnswerLetGo;
  /** The one big button on the screen, or a quieter place in a list. */
  main?: boolean;
}) {
  return (
    <View style={styles.answers}>
      <Button
        label={words.letGo.left}
        kind={main ? "primary" : "secondary"}
        onPress={() => onAnswer(sortId, "left")}
      />
      <Button
        label={words.letGo.tomorrow}
        kind="secondary"
        onPress={() => onAnswer(sortId, "tomorrow")}
      />
      <Button label={words.letGo.kept} kind="secondary" onPress={() => onAnswer(sortId, "kept")} />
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
  said: { flexDirection: "row", alignItems: "center", gap: space.s },
  words: { flex: 1 },
});
