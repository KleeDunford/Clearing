import { onramp } from "@clearing/content/onramp";
import type { HabitKey, RoadmapStep } from "@clearing/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { Button, Card, Icon, List, Mover, spoken, T, useReveal } from "@/components";
import { Enter } from "@/components/motion";
import { Tap } from "@/components/pressable";
import { useChanged } from "@/components/steady";
import { space, useTheme } from "@/theme";

const words = onramp.roadmap;

/**
 * The five habits down the page, joined by a dotted path. The one they are on is open, and any other
 * opens in its place. Moving one up or down is reported as it happens.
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
  /** The habit they are on. None once all five feel settled. */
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
  // What they opened, or closed, until something about the habits changes.
  const [picked, setPicked] = useState<HabitKey | "none" | null>(null);
  const open = picked ?? now;
  // The second half of a double tap would move the habit that has just come under the finger.
  useChanged(steps.map((s) => s.habit).join());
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
          const place = { n: i + 1, here: habit === now, last: i === last };
          if (ordering)
            return (
              <Stop key={habit} {...place}>
                <Movable habit={habit} onMove={onMove} top={i === 0} bottom={i === last} />
              </Stop>
            );
          const first = tonight && habit === now;
          return (
            <Enter key={habit} index={i + 1}>
              <Stop {...place}>
                <Habit
                  habit={habit}
                  over={habit === now && !tonight ? words.now : undefined}
                  why={first ? words.why(step, true) : line(step)}
                  open={habit === open}
                  onOpen={(is) => setPicked(is ? habit : "none")}
                >
                  {first ? (
                    <Tonight>{words.habits[habit].tonight}</Tonight>
                  ) : (
                    <Button
                      kind="secondary"
                      label={settled.includes(habit) ? words.unsettle : words.settle}
                      hint={words.habits[habit].title}
                      onPress={() => {
                        setPicked(null);
                        onSettle(habit, !settled.includes(habit));
                      }}
                    />
                  )}
                </Habit>
              </Stop>
            </Enter>
          );
        })}
      </List>
      <Button
        label={ordering ? words.reorder.done : words.reorder.open}
        kind="quiet"
        icon={ordering ? "check" : "shuffle"}
        onPress={() => {
          setPicked(null);
          setOrdering(!ordering);
        }}
      />
    </View>
  );
}

/** One habit: its name and why it stands there. Open, it is a card that says what it is, too. */
function Habit({
  habit,
  over,
  why,
  open,
  onOpen,
  children,
}: {
  habit: HabitKey;
  /** A line over its name. */
  over?: string;
  why: string | null;
  open: boolean;
  onOpen: (open: boolean) => void;
  children: ReactNode;
}) {
  const { color } = useTheme();
  const wrap = useReveal(open);
  const { title, what } = words.habits[habit];
  const head = (
    <Tap
      onPress={() => onOpen(!open)}
      accessibilityLabel={spoken(over, title, why)}
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      style={styles.head}
    >
      <View style={styles.words}>
        {over ? (
          <T as="small" tone="brand">
            {over}
          </T>
        ) : null}
        <T as={open ? "heading" : "strong"}>{title}</T>
        {why ? (
          <T as="small" tone="inkSoft">
            {why}
          </T>
        ) : null}
      </View>
      <Icon name={open ? "chevron-up" : "chevron-down"} size={20} color={color.inkQuiet} />
    </Tap>
  );
  if (!open) return <View style={styles.stop}>{head}</View>;
  return (
    <View ref={wrap}>
      <Card style={styles.open}>
        {head}
        <T>{what}</T>
        {children}
      </Card>
    </View>
  );
}

/** What to do about it on the first evening. */
function Tonight({ children }: { children: string }) {
  const { color } = useTheme();
  return (
    <View style={[styles.tonight, { borderTopColor: color.line }]}>
      <Icon name="moon" size={22} color={color.brand} />
      <T style={styles.words}>{children}</T>
    </View>
  );
}

/** A habit that can change places, while they are changing the order. */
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
      <Mover
        name={title}
        up={words.reorder.up(title)}
        down={words.reorder.down(title)}
        onUp={top ? undefined : () => onMove(habit, -1)}
        onDown={bottom ? undefined : () => onMove(habit, 1)}
      />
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
  head: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: 44 },
  tonight: { flexDirection: "row", gap: space.m, borderTopWidth: 1, paddingTop: space.m },
  // Its name stands beside the number.
  stop: { marginTop: -2, paddingBottom: space.l },
  // The name stands beside the number.
  movable: { marginTop: -12, paddingBottom: space.s },
});
