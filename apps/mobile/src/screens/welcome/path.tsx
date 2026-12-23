import { onramp } from "@clearing/content/onramp";
import type { HabitKey, RoadmapStep } from "@clearing/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { Button, Card, Icon, T, Tap } from "@/components";
import { Enter } from "@/components/motion";
import { radius, space, useTheme } from "@/theme";

const words = onramp.roadmap;

/** The five habits down the page, joined by a dotted path. The first one is open. */
export function Path({
  steps,
  onMove,
}: {
  steps: RoadmapStep[];
  onMove: (habit: HabitKey, by: -1 | 1) => void;
}) {
  const [ordering, setOrdering] = useState(false);
  const [first, ...later] = steps;
  if (!first) return null;
  return (
    <View style={styles.path}>
      {ordering ? (
        steps.map((step, i) => (
          <Stop key={step.habit} n={i + 1} here={i === 0} last={i === steps.length - 1}>
            <Movable
              habit={step.habit}
              onMove={onMove}
              top={i === 0}
              bottom={i === steps.length - 1}
            />
          </Stop>
        ))
      ) : (
        <>
          <Stop n={1} here>
            <First step={first} />
          </Stop>
          <Stop>
            <T as="label" tone="inkSoft" style={styles.later}>
              {words.laterTitle}
            </T>
          </Stop>
          {later.map((step, i) => (
            <Enter key={step.habit} index={i + 2}>
              <Stop n={i + 2} last={i === later.length - 1}>
                <View style={styles.stop}>
                  <T as="strong">{words.habits[step.habit].title}</T>
                  {/* "It can wait" is said once, by the heading. */}
                  {step.reason !== "next" || step.habit === "reflect" ? (
                    <T as="small" tone="inkSoft">
                      {words.why(step)}
                    </T>
                  ) : null}
                </View>
              </Stop>
            </Enter>
          ))}
        </>
      )}
      <Button
        label={ordering ? words.reorder.done : words.reorder.open}
        kind="quiet"
        icon={ordering ? "check" : "shuffle"}
        onPress={() => setOrdering(!ordering)}
      />
    </View>
  );
}

/** The habit to start with: why this one, what it is, and what to do tonight. */
function First({ step }: { step: RoadmapStep }) {
  const { color, textScale } = useTheme();
  // On a narrow page the words need the room the moon would take.
  const roomy = useWindowDimensions().width / textScale >= 360;
  const habit = words.habits[step.habit];
  return (
    <Card style={styles.first}>
      <View style={styles.heading}>
        <T as="heading">{habit.title}</T>
        <T as="small" tone="inkSoft">
          {words.why(step, true)}
        </T>
      </View>
      <T>{habit.what}</T>
      <View style={[styles.tonight, { backgroundColor: color.goldWash }]}>
        {roomy && <Icon name="moon" size={22} color={color.gold} />}
        <T style={styles.words}>{habit.tonight}</T>
      </View>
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
  first: { marginBottom: space.l },
  heading: { gap: space.xs },
  tonight: {
    flexDirection: "row",
    gap: space.m,
    borderRadius: radius.field,
    padding: space.l,
  },
  later: { paddingBottom: space.m },
  stop: { gap: 2, paddingTop: 7, paddingBottom: space.xl, minHeight: 64 },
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
