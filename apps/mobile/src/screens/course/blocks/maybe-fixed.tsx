import { safetyWords } from "@clearing/content/safety";
import { answerSafety, finishSteps, maybeFixed, reopenSteps, safetyOf } from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, T, useReveal, useSay } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { gap, useTheme } from "@/theme";

const words = safetyWords.item;

/**
 * Their answer says it is fine now, and the safety list still has it as a problem. Marking it
 * fixed here does the same as on the list, and can be taken back.
 */
export function MaybeFixed({
  savesTo,
  answer,
}: {
  savesTo: "safety.paths" | "safety.alarms";
  answer: string;
}) {
  const { color } = useTheme();
  const data = useData();
  const [marked, setMarked] = useState<{ item: SafetyItem; at: number; for: string } | null>(null);
  const item = maybeFixed(data, savesTo, answer);
  const done =
    marked && marked.for === answer && safetyOf(data).answers[marked.item] === "ok" ? marked : null;
  useSay(done && words.fixedNote);
  const offer = useReveal(!!item);
  const after = useReveal(!!done);

  const mark = (which: SafetyItem, at: number | null) => {
    tap(at ? "done" : "choice");
    const before = store.getData();
    const { fixes } = safetyWords.items[which];
    // The steps they put in a room for this are done with too, until they take it back.
    const steps = at
      ? finishSteps(before, fixes, at)
      : marked
        ? reopenSteps(before, fixes, marked.at, now())
        : [];
    void commit([...answerSafety(before, which, at ? "ok" : "problem", at ?? now()), ...steps]);
    setMarked(at ? { item: which, at, for: answer } : null);
  };

  if (item)
    return (
      <View key="offer" ref={offer} style={styles.offer}>
        <Button
          kind="secondary"
          icon="check"
          label={words.fixed}
          onPress={() => mark(item, now())}
        />
      </View>
    );
  if (!done) return null;
  return (
    <View key="done" ref={after} style={styles.offer}>
      <View style={styles.fixed}>
        <Icon name="check-circle" color={color.brand} />
        <T as="strong" tone="brand" style={styles.shrink}>
          {words.fixedNote}
        </T>
      </View>
      <Button
        kind="quiet"
        label={words.undo}
        onPress={() => mark(done.item, null)}
        style={styles.undo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { marginTop: gap.under, gap: gap.under, alignItems: "flex-start" },
  fixed: { flexDirection: "row", alignItems: "center", gap: gap.under },
  undo: { paddingHorizontal: 0 },
  shrink: { flexShrink: 1 },
});
