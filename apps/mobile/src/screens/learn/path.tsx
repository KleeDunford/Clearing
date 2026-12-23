import { learnWords } from "@clearing/content/learn";
import type { LessonStatus } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { Icon, T, Tap } from "@/components";
import { space, type, useTheme } from "@/theme";
import type { PathLesson } from "./index";

const words = learnWords.path;
const MARK = 26;

/** The line under a lesson, what a screen reader says after its title, and whether it can be opened. */
const STATES: Record<LessonStatus, { line?: string; spoken?: string; opens?: boolean }> = {
  done: { spoken: words.done, opens: true },
  open: { line: words.today, opens: true },
  inProgress: { line: words.today, opens: true },
  tomorrow: { line: words.tomorrow },
  later: { spoken: words.later },
};

/** Every lesson in this person's order, along a footpath. What has been opened can be opened again. */
export function Path({ lessons }: { lessons: readonly PathLesson[] }) {
  const ahead = lessons.some(({ status }) => status !== "done");
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <T as="heading">{words.title(lessons.length)}</T>
        {ahead ? <T tone="inkSoft">{words.detail}</T> : null}
      </View>
      <View role="list">
        {lessons.map((lesson, i) => (
          <Stop key={lesson.day.id} {...lesson} first={i === 0} last={i === lessons.length - 1} />
        ))}
      </View>
    </View>
  );
}

function Stop({ day, status, first, last }: PathLesson & { first: boolean; last: boolean }) {
  const router = useRouter();
  const { color } = useTheme();
  const { line = "", spoken = line, opens = false } = STATES[status];
  const row = (
    <>
      <Trail status={status} first={first} last={last} />
      <View style={styles.words}>
        <T as={opens ? "strong" : "body"} tone={status === "later" ? "inkSoft" : "ink"}>
          {day.title}
        </T>
        {line ? (
          <T as="small" tone={status === "tomorrow" ? "inkSoft" : "brand"}>
            {line}
          </T>
        ) : null}
      </View>
      {opens && <Icon name="chevron-right" color={color.inkQuiet} />}
    </>
  );
  const label = `${day.title}. ${spoken}`;
  return (
    <View role="listitem">
      {opens ? (
        <Tap
          onPress={() => router.push(`/course/${day.id}`)}
          accessibilityLabel={label}
          style={styles.stop}
        >
          {row}
        </Tap>
      ) : (
        <View accessible accessibilityLabel={label} style={styles.stop}>
          {row}
        </View>
      )}
    </View>
  );
}

/** A dotted footpath with a mark at each lesson: a check where they've been, a ring ahead. */
function Trail({ status, first, last }: { status: LessonStatus; first: boolean; last: boolean }) {
  const { color, textScale } = useTheme();
  const middle = space.m + (type.strong.line * textScale) / 2;
  const done = status === "done";
  const now = status === "open" || status === "inProgress";
  const dots = {
    stroke: color.lineStrong,
    strokeWidth: 2.5,
    strokeLinecap: "round" as const,
    strokeDasharray: "0.1 8",
  };
  return (
    <View style={styles.trail}>
      <View style={[styles.path, first && { top: middle }, last && { height: middle }]}>
        <Svg width={4} height="100%" aria-hidden>
          <Line x1={2} y1={0} x2={2} y2="100%" {...dots} />
        </Svg>
      </View>
      <View
        style={[
          styles.mark,
          {
            marginTop: middle - MARK / 2,
            backgroundColor: done ? color.brand : now ? color.goldWash : color.page,
            borderColor: done ? color.brand : now ? color.gold : color.lineStrong,
          },
        ]}
      >
        {done && <Icon name="check" size={16} color={color.onBrand} />}
        {now && <View style={[styles.here, { backgroundColor: color.gold }]} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m, marginTop: space.l },
  heading: { gap: space.xs },
  stop: { flexDirection: "row", gap: space.m, alignItems: "center" },
  trail: { width: MARK, alignSelf: "stretch", alignItems: "center" },
  path: { position: "absolute", top: 0, bottom: 0, width: 4, overflow: "hidden" },
  mark: {
    width: MARK,
    height: MARK,
    borderRadius: MARK / 2,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  here: { width: 10, height: 10, borderRadius: 5 },
  words: { flex: 1, paddingVertical: space.m },
});
