/** The payoff: five habits as a path, the first one opened with what to do tonight. */
import { onramp } from "@clearing/content/onramp";
import { buildRoadmap, moveHabit } from "@clearing/core";
import type { HabitKey, RoadmapStep } from "@clearing/core";
import { Button } from "@/components";
import { Path } from "@/screens/roadmap/path";
import type { Step } from "./view";

export const roadmap: Step = ({ draft, change, next }) => {
  const words = onramp.roadmap;
  const offered = buildRoadmap(draft);
  const steps: RoadmapStep[] = draft.order
    ? draft.order.map((habit) => offered.find((s) => s.habit === habit)!)
    : offered;
  const move = (habit: HabitKey, by: -1 | 1) =>
    change({
      order: moveHabit(
        steps.map((s) => s.habit),
        habit,
        by,
      ),
    });
  return {
    title: words.title,
    help: words.body,
    body: <Path steps={steps} now={steps[0]?.habit} tonight onMove={move} />,
    footer: <Button label={words.button} onPress={() => next()} />,
  };
};
