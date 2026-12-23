import { SUPPORTER_DAYS } from "@clearing/content/course";
import { supporterToday as words } from "@clearing/content/supporter";
import { today } from "@clearing/content/today";
import { courseOrder, currentLesson, dayStatus } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { useData, useToday } from "@/data";
import { LinkRow } from "@/screens/tools/link-row";
import { space } from "@/theme";
import { NotDurable } from "./not-durable";
import { Unreadable } from "./unreadable";
import { useRoom } from "./use-room";

/** Today for someone who cares about a person who finds it hard to let go. */
export function SupporterToday() {
  const router = useRouter();
  const { say, help } = words;
  return (
    <Screen title={words.title} lede={words.lede} testID="today">
      <View style={styles.page}>
        <NotDurable />
        <Unreadable />
        <Lesson />
        <View>
          <LinkRow first {...say} onPress={() => router.push("/share")} />
          <LinkRow {...help} onPress={() => router.push("/help")} />
          <LinkRow title={today.links.settings} onPress={() => router.push("/settings")} />
        </View>
        <T as="small" tone="inkSoft">
          {words.apart}
        </T>
      </View>
    </Screen>
  );
}

function Lesson() {
  const router = useRouter();
  const data = useData();
  const date = useToday();
  const { lesson } = words;
  const now = currentLesson(data, SUPPORTER_DAYS, "supporter", date);
  if (now) {
    const { day, status } = now;
    return (
      <LessonCard
        art={day.cards.find((card) => card.spot)?.spot ?? "notebook"}
        label={lesson.heading}
        title={day.title}
        detail={lesson.minutes(day.minutes)}
      >
        <Button
          label={status === "inProgress" ? lesson.resume : lesson.start}
          onPress={() => router.push(`/course/${day.id}` as Href)}
        />
      </LessonCard>
    );
  }
  const next = courseOrder(data, SUPPORTER_DAYS, "supporter").find(
    (day) => dayStatus(data, SUPPORTER_DAYS, "supporter", day.id, date) === "tomorrow",
  );
  return next ? (
    <LessonCard
      art="cup"
      title={lesson.tomorrow.title}
      detail={lesson.tomorrow.detail(next.title)}
    />
  ) : (
    <LessonCard art="seedling" title={lesson.finished.title} detail={lesson.finished.detail}>
      <Button
        kind="secondary"
        label={lesson.finished.button}
        onPress={() => router.navigate("/learn")}
      />
    </LessonCard>
  );
}

function LessonCard({
  art,
  label,
  title,
  detail,
  children,
}: {
  art: SpotName;
  label?: string;
  title: string;
  detail: string;
  children?: React.ReactNode;
}) {
  const drawn = useRoom().height >= 640;
  return (
    <Card style={styles.card}>
      {drawn && <Spot name={art} size={104} />}
      <View style={styles.words}>
        {label ? (
          <T as="label" tone="brand">
            {label}
          </T>
        ) : null}
        <T as="heading">{title}</T>
        <T tone="inkSoft">{detail}</T>
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xl + 4, paddingTop: space.s },
  card: { gap: space.l },
  words: { gap: space.xs },
});
