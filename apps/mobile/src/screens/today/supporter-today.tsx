import { SUPPORTER_DAYS } from "@clearing/content/course";
import { supporterToday as words } from "@clearing/content/supporter";
import { today } from "@clearing/content/today";
import { courseOrder, currentLesson, dayStatus, isEvening } from "@clearing/core";
import { hasVisitPage, visitPage } from "@clearing/core/share";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, Columns, HelpCorner, LinkRow, Screen, T, Written } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { useData, useNow, useToday } from "@/data";
import { gap, space, useRoom } from "@/theme";
import { NotDurable } from "./not-durable";
import { Unreadable } from "./unreadable";

/**
 * Today for someone who cares about a person who finds it hard to let go. The lesson leads while
 * there is one. After that their page for the next visit does. In the evening the first line under
 * it is for the day a visit went wrong: it asks nothing, and is there for whoever needs it.
 */
export function SupporterToday() {
  const router = useRouter();
  const data = useData();
  const lesson = currentLesson(data, SUPPORTER_DAYS, "supporter", useToday());
  const evening = isEvening(data, useNow());
  const { fight, before, say, home, showing } = words;
  const rows: { row: { title: string; detail: string }; spot: SpotName; to: Href }[] = [
    ...(evening ? [{ row: fight, spot: "wave" as const, to: "/share/fight" as const }] : []),
    ...(lesson ? [{ row: before, spot: "door" as const, to: "/share/visit" as const }] : []),
    { row: say, spot: "chairs", to: "/share" },
    { row: home, spot: "alarm", to: "/share/home" },
    { row: showing, spot: "letter", to: "/share/showing" },
  ];
  return (
    <Screen title={words.title} lede={words.lede} end={<HelpCorner />} wide testID="today">
      <View style={styles.page}>
        <NotDurable />
        <Unreadable />
        <Columns>
          {lesson ? <Lesson {...lesson} /> : <NextVisit />}
          <View>
            {rows.map(({ row, spot, to }, i) => (
              <LinkRow
                key={row.title}
                first={!i}
                spot={spot}
                {...row}
                onPress={() => router.push(to)}
              />
            ))}
            <LinkRow
              icon="settings"
              title={today.links.settings}
              onPress={() => router.push("/settings")}
            />
          </View>
        </Columns>
      </View>
    </Screen>
  );
}

function Lesson({ day, status }: NonNullable<ReturnType<typeof currentLesson<Day>>>) {
  const router = useRouter();
  const { lesson } = words;
  return (
    <MainCard art={day.cards.find((card) => card.spot)?.spot ?? "notebook"}>
      <View style={styles.words}>
        <T as="label" tone="brand">
          {lesson.heading}
        </T>
        <T as="heading">{day.title}</T>
        <T tone="inkSoft">{lesson.minutes(day.minutes)}</T>
      </View>
      <Button
        label={status === "inProgress" ? lesson.resume : lesson.start}
        onPress={() => router.push(`/course/${day.id}` as Href)}
      />
    </MainCard>
  );
}
type Day = (typeof SUPPORTER_DAYS)[number];

/** Today's lesson is done, or all of them are: what they came for is the next visit. */
function NextVisit() {
  const router = useRouter();
  const data = useData();
  const date = useToday();
  const page = visitPage(data);
  const has = hasVisitPage(page);
  const { visit, before, lesson } = words;
  const tomorrow = courseOrder(data, SUPPORTER_DAYS, "supporter").find(
    (day) => dayStatus(data, SUPPORTER_DAYS, "supporter", day.id, date) === "tomorrow",
  );
  return (
    <View style={styles.next}>
      {tomorrow ? <T tone="inkSoft">{lesson.tomorrow(tomorrow.title)}</T> : null}
      <MainCard art="door">
        <View style={styles.words}>
          <T as="heading">{before.title}</T>
          {page.together ? <Written>{page.together}</Written> : null}
          <T tone="inkSoft">{has ? visit.detail : visit.empty}</T>
        </View>
        <Button
          label={has ? visit.open : visit.start}
          onPress={() => router.push("/share/visit")}
        />
      </MainCard>
    </View>
  );
}

function MainCard({ art, children }: { art: SpotName; children: React.ReactNode }) {
  const drawn = useRoom().height >= 640;
  return (
    <Card style={styles.card}>
      {drawn && <Spot name={art} size={96} trim />}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { gap: gap.section },
  card: { gap: space.l },
  words: { gap: space.xs },
  next: { gap: space.l },
});
