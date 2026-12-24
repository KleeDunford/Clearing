import type { CourseDay } from "@clearing/content/course";
import { learnWords, lessonWords } from "@clearing/content/learn";
import { minutesLeft } from "@clearing/core";
import type { LessonReason } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, T } from "@/components";
import { Plate } from "@/components/art";
import { useData } from "@/data";
import { gap, space, useDrawing } from "@/theme";
import { ownDrawing } from "./lessons";

/** The lesson for today. The one thing to do on this page. */
export function LessonNow({
  day,
  status,
  reason,
}: {
  day: CourseDay;
  status: "open" | "inProgress";
  reason: LessonReason;
}) {
  const router = useRouter();
  const progress = useData().course[day.id];
  const started = status === "inProgress";
  const why = learnWords.why(reason);
  return (
    <Card style={styles.card}>
      <Plate name={ownDrawing(day)} height={useDrawing().page} />
      <View style={styles.words}>
        <T as="small" tone="inkSoft">
          {started
            ? lessonWords.left(minutesLeft(day, progress?.answers, progress?.cardIndex))
            : learnWords.now.open(day.minutes)}
        </T>
        <T as="title" level={2} style={styles.title}>
          {day.title}
        </T>
        <T>{day.summary}</T>
        {why ? (
          <T as="small" tone="inkSoft">
            {why}
          </T>
        ) : null}
      </View>
      <Button
        label={started ? learnWords.resume : learnWords.start}
        onPress={() => router.navigate(`/course/${day.id}`)}
      />
    </Card>
  );
}

/** Today's is done, or all of them are. Nothing to press. */
export function NoLessonNow({
  next,
  read,
  count,
}: {
  /** The one for tomorrow. */
  next: CourseDay | undefined;
  /** The one they read last, whose drawing this is. */
  read: CourseDay | undefined;
  /** How many there are, once all of them are read. */
  count: number | null;
}) {
  const { tomorrow, finished } = learnWords;
  return (
    <View style={styles.card}>
      <Plate name={read ? ownDrawing(read) : "notebook"} height={useDrawing().page} />
      <View style={styles.words}>
        <T as="heading">{next ? tomorrow.title : finished.title(count)}</T>
        <T tone="inkSoft">{next ? tomorrow.detail(next.title) : finished.detail}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  words: { gap: gap.under },
  title: { marginTop: gap.overTitle - gap.under },
});
