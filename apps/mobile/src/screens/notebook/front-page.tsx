import { history } from "@clearing/content/history";
import { notebookWords } from "@clearing/content/notebook";
import { patternWords } from "@clearing/content/patterns";
import { formatDate } from "@clearing/core";
import type { Data, Reflection } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Columns,
  Empty,
  Line,
  Lines,
  Screen,
  spoken,
  T,
  Tap,
  Taped,
  Written,
} from "@/components";
import { Weather } from "@/components/art";
import type { SpotName } from "@/components/art";
import { useData } from "@/data";
import { ExampleRow, wordsOf } from "@/screens/history/day-row";
import { space } from "@/theme";
import { notebookOf, pageOf } from "./parts";

/** The first page: the last day they wrote about, in their own words, and the way to the rest. */
export function FrontPage() {
  const router = useRouter();
  const data = useData();
  const last = lastDay(data);
  const { memories, reframe, rule, thankYous } = notebookWords;
  const rows: { title: string; spot: SpotName; to: Href }[] = [
    { title: history.title, spot: "notebook", to: "/history" },
    { title: memories.title, spot: "photo", to: pageOf("memories") },
    { title: reframe.title, spot: "page", to: pageOf("reframe") },
    { title: rule.title, spot: "door", to: pageOf("rule") },
    // The notes come from the clearing, so they have no row before there is one.
    ...(notebookOf(data).thankYous.length
      ? [{ title: thankYous.title, spot: "letter" as const, to: pageOf("thankYous") }]
      : []),
    { title: patternWords.title, spot: "calendar", to: "/patterns" },
  ];
  return (
    <Screen title={notebookWords.title} wide>
      <Columns>
        {last ? (
          <LastDay day={last} />
        ) : (
          <Empty title={history.empty.title} body={history.empty.body} example={<ExampleRow />}>
            <Button label={history.empty.button} onPress={() => router.push("/reflect/today")} />
          </Empty>
        )}
        <Lines label={notebookWords.title}>
          {rows.map(({ title, spot, to }) => (
            <Line key={title} title={title} spot={spot} onPress={() => router.push(to)} />
          ))}
        </Lines>
      </Columns>
    </Screen>
  );
}

/** The newest day with a sentence of their own, or else the newest day. */
function lastDay(data: Data): Reflection | undefined {
  const days = Object.keys(data.reflections)
    .sort()
    .reverse()
    .map((id) => data.reflections[id]!);
  return days.find((day) => wordsOf(data, day).own) ?? days[0];
}

/** One day as a piece of paper taped into the notebook. It opens the day. */
function LastDay({ day }: { day: Reflection }) {
  const router = useRouter();
  const { own, facts } = wordsOf(useData(), day);
  const date = formatDate(day.id);
  return (
    <Tap
      onPress={() => router.push(`/reflect/${day.id}`)}
      accessibilityLabel={spoken(date, own, ...facts)}
    >
      <Taped tilt={-1} style={styles.paper}>
        <View style={styles.head}>
          <T as="small" tone="inkSoft" style={styles.date}>
            {date}
          </T>
          {day.dayRating ? <Weather day={day.dayRating} size={48} /> : null}
        </View>
        {own ? <Written>{own}</Written> : facts.map((fact) => <T key={fact}>{fact}</T>)}
      </Taped>
    </Tap>
  );
}

const styles = StyleSheet.create({
  paper: { padding: space.l, gap: space.s },
  head: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: 48 },
  date: { flex: 1 },
});
