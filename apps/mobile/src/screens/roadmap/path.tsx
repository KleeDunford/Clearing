import { onramp } from "@clearing/content/onramp";
import type { HabitKey, RoadmapStep } from "@clearing/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { Button, Card, Icon, List, T, Tap } from "@/components";
import { Enter } from "@/components/motion";
import { radius, space, useTheme } from "@/theme";

const words = onramp.roadmap;

/**
 * The five habits down the page, joined by a dotted path. The one being built now is open.
 * Moving one up or down is reported as it happens.
 */
export function Path({
  steps,
  now,
  settled = [],
  tonight,
  onMove,
  onSettle,
}: {
  steps: readonly RoadmapStep[];
  /** The habit being built now. None once all five feel settled. */
  now?: HabitKey;
  /** Habits they have called settled. */
  settled?: readonly HabitKey[];
  /** The first time it is shown: what to do tonight. Later, Today says what to do. */
  tonight?: boolean;
  onMove: (habit: HabitKey, by: -1 | 1) => void;
  /** "This one feels settled", or not after all. */
  onSettle: (habit: HabitKey, settled: boolean) => void;
}) {
  const [ordering, setOrdering] = useState(false);
  const at = steps.findIndex((s) => s.habit === now);
  const last = steps.length - 1;
  const line = (step: RoadmapStep) => {
    // With all five settled, the line over the list has said it for each of them.
    if (settled.includes(step.habit)) return now ? words.settled : null;
    // "It can wait" is said once, by the heading.
    if (tonight && step.habit === "reflect") return words.why(step);
    return step.reason === "next" ? null : words.reasons[step.reason];
  };
  return (
    <View style={styles.path}>
      <List>
        {steps.map((step, i) => {
          const { habit } = step;
          if (ordering)
            return (
              <Stop key={habit} n={i + 1} here={i === at} last={i === last}>
                <Movable habit={habit} onMove={onMove} top={i === 0} bottom={i === last} />
              </Stop>
            );
          if (i === at)
            return (
              <Stop key={habit} n={i + 1} here last={i === last}>
                <Open step={step} tonight={tonight} onSettle={() => onSettle(habit, true)} />
              </Stop>
            );
          const said = line(step);
          return (
            <Enter key={habit} index={i + 1}>
              <Stop n={i + 1} last={i === last}>
                <View style={styles.stop}>
                  <T as="strong">{words.habits[habit].title}</T>
                  {said ? (
                    <T as="small" tone="inkSoft">
                      {said}
                    </T>
                  ) : null}
                  {settled.includes(habit) && (
                    <Button
                      kind="quiet"
                      label={words.unsettle}
                      hint={words.habits[habit].title}
                      onPress={() => onSettle(habit, false)}
                      style={styles.start}
                    />
                  )}
                </View>
              </Stop>
            </Enter>
          );
        })}
      </List>
      <Button
        label={ordering ? words.reorder.done : words.reorder.open}
        kind="quiet"
        icon={ordering ? "check" : "shuffle"}
        onPress={() => setOrdering(!ordering)}
      />
    </View>
  );
}

/** The habit to work on: why this one, what it is and, the first time, what to do tonight. */
function Open({
  step,
  tonight,
  onSettle,
}: {
  step: RoadmapStep;
  tonight?: boolean;
  onSettle: () => void;
}) {
  const { color } = useTheme();
  const habit = words.habits[step.habit];
  const why = tonight || step.reason !== "next" ? words.why(step, true) : null;
  return (
    <Card style={styles.open}>
      <View style={styles.heading}>
        <T as="heading">{habit.title}</T>
        {why ? (
          <T as="small" tone="inkSoft">
            {why}
          </T>
        ) : null}
      </View>
      <T>{habit.what}</T>
      {tonight ? (
        <View style={[styles.tonight, { borderTopColor: color.line }]}>
          <Icon name="moon" size={22} color={color.brand} />
          <T style={styles.words}>{habit.tonight}</T>
        </View>
      ) : (
        <Button kind="secondary" label={words.settle} onPress={onSettle} />
      )}
    </Card>
  );
}

function Movable({
  habit,
  onMove,
  top,
  bottom,
}: {
  habit: HabitKey;
  onMove: (habit: HabitKey, by: -1 | 1) => void;
  top: boolean;
  bottom: boolean;
}) {
  const { title } = words.habits[habit];
  return (
    <View style={styles.movable}>
      <T as="strong" style={styles.name}>
        {title}
      </T>
      <Tap
        onPress={() => onMove(habit, -1)}
        disabled={top}
        accessibilityLabel={words.reorder.up(title)}
        style={styles.arrow}
      >
        <Icon name="arrow-up" />
      </Tap>
      <Tap
        onPress={() => onMove(habit, 1)}
        disabled={bottom}
        accessibilityLabel={words.reorder.down(title)}
        style={styles.arrow}
      >
        <Icon name="arrow-down" />
      </Tap>
    </View>
  );
}

/** One place on the path: its number, and the dots that lead on to the next. */
function Stop({
  n,
  here,
  last,
  children,
}: {
  n?: number;
  here?: boolean;
  last?: boolean;
  children: ReactNode;
}) {
  const { color } = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.gutter}>
        {!last && (
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" aria-hidden>
            <Line
              x1="50%"
              x2="50%"
              y1={n ? 46 : 2}
              y2="100%"
              stroke={color.lineStrong}
              strokeWidth={3}
              strokeDasharray="0.1 9"
              strokeLinecap="round"
            />
          </Svg>
        )}
        {n ? (
          <View
            style={[
              styles.number,
              {
                backgroundColor: here ? color.brand : color.page,
                borderColor: here ? color.brand : color.lineStrong,
              },
            ]}
          >
            <T as="strong" tone={here ? "onBrand" : "ink"} center>
              {n}
            </T>
          </View>
        ) : null}
      </View>
      <View style={styles.words}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  path: { paddingTop: space.xs },
  row: { flexDirection: "row", gap: space.m },
  gutter: { width: 40, alignItems: "center" },
  number: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  words: { flex: 1 },
  open: { marginBottom: space.l },
  heading: { gap: space.xs },
  tonight: { flexDirection: "row", gap: space.m, borderTopWidth: 1, paddingTop: space.m },
  stop: { gap: 2, paddingTop: 7, paddingBottom: space.xl, minHeight: 64 },
  start: { alignSelf: "flex-start", paddingHorizontal: 0 },
  name: { flex: 1, paddingTop: 7 },
  movable: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingBottom: space.l,
    minHeight: 68,
  },
  arrow: {
    marginTop: -4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
});
