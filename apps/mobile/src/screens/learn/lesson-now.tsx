import type { CourseDay } from "@clearing/content/course";
import { learnWords } from "@clearing/content/learn";
import type { LessonReason } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, T } from "@/components";
import { Plate } from "@/components/art";
import { gap, space, useRoom } from "@/theme";

/** Lower than on the lesson's own card, so that the button is in sight with it. */
const usePictureHeight = () => (useRoom().height < 640 ? 100 : 150);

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
  const started = status === "inProgress";
  const why = learnWords.why(reason);
  return (
    <Card style={styles.card}>
      <Plate name={day.cards[0]?.spot ?? "notebook"} height={usePictureHeight()} />
      <View style={styles.words}>
        <T as="small" tone="inkSoft">
          {started ? learnWords.now.inProgress : learnWords.now.open(day.minutes)}
        </T>
        <T as="title" style={styles.title}>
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
export function NoLessonNow({ day, count }: { day: CourseDay | undefined; count: number }) {
  const { tomorrow, finished } = learnWords;
  return (
    <View style={styles.card}>
      <Plate name={day ? "cup" : "seedling"} height={usePictureHeight()} />
      <View style={styles.words}>
        <T as="heading">{day ? tomorrow.title : finished.title(count)}</T>
        <T tone="inkSoft">{day ? tomorrow.detail(day.title) : finished.detail}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  words: { gap: gap.under },
  title: { marginTop: gap.overTitle - gap.under },
});
