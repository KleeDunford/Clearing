import { learnWords } from "@clearing/content/learn";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, T } from "@/components";
import { Spot } from "@/components/art";
import { useShort } from "@/screens/course/use-short";
import { space } from "@/theme";
import type { PathLesson } from "./index";

/** The lesson that is open now. The one thing to do on this page. */
export function LessonNow({ day, status }: PathLesson) {
  const router = useRouter();
  const started = status === "inProgress";
  const short = useShort();
  return (
    <Card style={styles.card}>
      <Spot name={day.cards[0]?.spot ?? "notebook"} size={short ? 72 : 120} />
      <View style={styles.words}>
        <T as="label" tone="brand">
          {started ? learnWords.now.inProgress : learnWords.now.open}
        </T>
        <T as="title">{day.title}</T>
        <T>{day.summary}</T>
        {started ? null : (
          <T as="small" tone="inkSoft">
            {learnWords.minutes(day.minutes)}
          </T>
        )}
      </View>
      <Button
        label={started ? learnWords.resume : learnWords.start}
        onPress={() => router.navigate(`/course/${day.id}`)}
      />
    </Card>
  );
}

/** Today's is done, or all of them are. Nothing to press. */
export function NoLessonNow({ lessons }: { lessons: readonly PathLesson[] }) {
  const next = lessons.find(({ status }) => status === "tomorrow")?.day;
  const { tomorrow, finished } = learnWords;
  return (
    <View style={styles.rest}>
      <Spot name={next ? "cup" : "seedling"} size={120} />
      <View style={styles.words}>
        <T as="heading">{next ? tomorrow.title : finished.title(lessons.length)}</T>
        <T tone="inkSoft">{next ? tomorrow.detail(next.title) : finished.detail}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l, paddingVertical: space.xl },
  words: { gap: space.xs },
  rest: { gap: space.m },
});
