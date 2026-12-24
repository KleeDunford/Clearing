import { onramp } from "@clearing/content/onramp";
import { roomWords } from "@clearing/content/rooms";
import {
  habitInFocus,
  moveHabit,
  profileOf,
  reorderRoadmap,
  roadmapOf,
  settleHabit,
} from "@clearing/core";
import type { HabitKey } from "@clearing/core";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, say, Screen, T, useReveal } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { Again } from "./again";
import { Path } from "./path";

const words = onramp.roadmap;

function move(habit: HabitKey, by: -1 | 1) {
  const data = store.getData();
  const order = moveHabit(profileOf(data).roadmap, habit, by);
  void commit(reorderRoadmap(data, order, now()));
  say(roomWords.order.moved(words.habits[habit].title, order.indexOf(habit) + 1, order.length));
}

/**
 * The five habits, to look at, to put in another order, and to call settled (`/roadmap`). With
 * `?new=1` it is what six answers have led to: then it says what to do tonight.
 */
export function RoadmapScreen() {
  const data = useData();
  const router = useRouter();
  const fresh = !!useLocalSearchParams<{ new?: string }>().new;
  /** `was`: it was the one they were on, so another one is next. */
  const [said, setSaid] = useState<{ habit: HabitKey; settled: boolean; was: boolean } | null>(
    null,
  );
  useChanged(said);
  const steps = roadmapOf(data);
  // The welcome is where it is made. Someone here for another person is sent on to Today.
  if (!steps.length) return <Redirect href="/welcome" />;

  const { settled = [] } = profileOf(data);
  const building = habitInFocus(data) ?? undefined;
  const settle = (habit: HabitKey, is: boolean) =>
    void commit(settleHabit(store.getData(), habit, is, now()));
  const next = said?.was && building && words.said.next(words.habits[building].title);
  return (
    <Screen
      title={words.title}
      lede={fresh ? words.body : words.again(!!building)}
      back
      footer={
        fresh ? <Button label={words.button} onPress={() => router.dismissTo("/")} /> : undefined
      }
    >
      <Said
        key={said ? `${said.habit} ${said.settled}` : ""}
        onUndo={() => {
          if (said) settle(said.habit, !said.settled);
          setSaid(null);
        }}
      >
        {said &&
          (said.settled ? [words.said.settled, next].filter(Boolean).join(" ") : words.said.again)}
      </Said>
      {fresh ? null : <Again />}
      <Path
        steps={steps}
        now={building}
        settled={settled}
        tonight={fresh}
        onMove={(habit, by) => {
          setSaid(null);
          move(habit, by);
        }}
        onSettle={(habit, is) => {
          settle(habit, is);
          setSaid({ habit, settled: is, was: habit === building });
        }}
      />
    </Screen>
  );
}

/** What was changed, once, over the list it changed, with a way back. */
function Said({ children, onUndo }: { children: string | null; onUndo: () => void }) {
  const wrap = useReveal(!!children);
  return (
    <View ref={wrap} accessibilityLiveRegion="polite">
      {children ? (
        <View style={styles.said}>
          <T style={styles.words}>{children}</T>
          <Button kind="quiet" label={words.undo} onPress={onUndo} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  said: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.s },
  // With big words the button goes under them.
  words: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
});
