import { onramp } from "@clearing/content/onramp";
import { today as todayWords } from "@clearing/content/today";
import { answerOffer, habitToTakeUp, undoOffer } from "@clearing/core";
import type { Data } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T, useSay } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData, useToday } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";

/**
 * A habit they called settled, when their monthly check says that it got harder. It is offered
 * once, here or on Today, and leaving it is as good an answer.
 */
export function Again() {
  const data = useData();
  const today = useToday();
  const [answer, setAnswer] = useState<{ said: string; before: Data } | null>(null);
  useChanged(answer);
  useSay(answer && answer.said);
  if (answer)
    return (
      <View style={styles.said}>
        <T style={styles.words}>{answer.said}</T>
        <Button
          kind="quiet"
          label={todayWords.undo}
          onPress={() => {
            void commit(undoOffer(answer.before, now()));
            setAnswer(null);
          }}
        />
      </View>
    );
  const habit = habitToTakeUp(data, today);
  if (!habit) return null;
  const words = todayWords.suggestion("again", onramp.roadmap.habits[habit].title);
  const say = (yes: boolean) => {
    const before = store.getData();
    void commit(answerOffer(before, { kind: "again", habit }, yes, now()));
    setAnswer({ said: yes ? words.done : todayWords.noted, before });
  };
  return (
    <View style={styles.offer}>
      <View style={styles.title}>
        <T as="heading">{words.title}</T>
        <T tone="inkSoft">{words.detail}</T>
      </View>
      <Button kind="secondary" label={words.yes} onPress={() => say(true)} />
      <Button kind="quiet" label={words.no} onPress={() => say(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { gap: space.s },
  title: { gap: space.xs, marginBottom: space.s },
  said: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.s },
  // With big words the button goes under them.
  words: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
});
