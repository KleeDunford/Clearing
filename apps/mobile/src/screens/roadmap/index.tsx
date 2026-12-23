import { onramp } from "@clearing/content/onramp";
import { moveHabit, profileOf, reorderRoadmap, roadmapOf } from "@clearing/core";
import type { HabitKey } from "@clearing/core";
import { Redirect } from "expo-router";
import { Screen } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { Path } from "./path";

const move = (habit: HabitKey, by: -1 | 1) => {
  const data = store.getData();
  void commit(reorderRoadmap(data, moveHabit(profileOf(data).roadmap, habit, by), now()));
};

/** The roadmap from the welcome, to look at again or put in another order (`/roadmap`). */
export function RoadmapScreen() {
  const data = useData();
  const steps = roadmapOf(data);
  const { settled = [] } = profileOf(data);
  // The welcome is where it is made. Someone here for another person is sent on to Today.
  if (!steps.length) return <Redirect href="/welcome" />;
  const building = steps.find((s) => !settled.includes(s.habit))?.habit;
  return (
    <Screen title={onramp.roadmap.title} lede={onramp.roadmap.again(!!building)} back>
      <Path steps={steps} now={building} settled={settled} onMove={move} />
    </Screen>
  );
}
