import { history } from "@clearing/content/history";
import { notebookWords } from "@clearing/content/notebook";
import { reflect } from "@clearing/content/reflect";
import { formatDate, ownWordsOn } from "@clearing/core";
import type { Reflection } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { spoken, T, Tap, Taped, Written } from "@/components";
import { Weather } from "@/components/art";
import { useData } from "@/data";
import { space } from "@/theme";
import { Facts, factsHeard, factsOf, feltLine, inList, quietLine } from "./facts";

/**
 * A day as a piece of paper taped into the notebook: the date, the weather, and their sentence the
 * way they wrote it. A day without one has what came in and out, and a quiet day one plain line.
 */
export function DayPaper({
  day,
  covered,
  onPress,
}: {
  day: Reflection;
  /** A hard day: it is here, and its words wait until they open it. */
  covered?: boolean;
  onPress?: () => void;
}) {
  const data = useData();
  const facts = inList(data, day);
  const own = covered ? "" : ownWordsOn(day);
  const hidden = covered && (day.learned || day.reframe) ? notebookWords.covered : null;
  const weather = day.dayRating ? reflect.day.ratings[day.dayRating] : null;
  const date = formatDate(day.id);
  const paper = (
    <Paper head={date} rating={day.dayRating}>
      {own ? (
        <Written ruled numberOfLines={LINES}>
          {own}
        </Written>
      ) : hidden ? (
        <T>{hidden}</T>
      ) : (
        <Facts {...facts} />
      )}
    </Paper>
  );
  if (!onPress) return paper;
  const heard = own ? [own] : hidden ? [hidden] : factsHeard(facts);
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken(date, weather, ...heard)}>
      {paper}
    </Tap>
  );
}

/**
 * The same paper at the end of the evening, whole: every word of theirs first, as they have written
 * it, and then the rest of the day. The title over it has the date.
 */
export function WholeDay({ day }: { day: Reflection }) {
  const data = useData();
  const facts = factsOf(data, day);
  const lines = [feltLine(day), ...facts.lines].filter(Boolean);
  const empty = !day.learned && !day.reframe && !lines.length && quietLine(data, day);
  return (
    <Paper head={day.dayRating && reflect.day.ratings[day.dayRating]} rating={day.dayRating}>
      {day.learned ? <Written ruled>{day.learned}</Written> : null}
      {day.reframe ? (
        <View>
          <T as="small" tone="inkSoft">
            {day.question ?? history.day.thought}
          </T>
          <Written ruled>{day.reframe}</Written>
        </View>
      ) : null}
      <Facts {...facts} lines={empty ? [empty] : lines} />
    </Paper>
  );
}

function Paper({
  head,
  rating,
  children,
}: {
  head: string | null;
  rating: Reflection["dayRating"];
  children: ReactNode;
}) {
  return (
    <Taped tilt={-1} style={styles.paper}>
      {head ? (
        <View style={styles.head}>
          <T as="small" tone="inkSoft" style={styles.date}>
            {head}
          </T>
          {rating ? <Weather day={rating} size={48} /> : null}
        </View>
      ) : null}
      {children}
    </Taped>
  );
}

/** A long evening is whole on its own page. Here it leaves room for what stands under it. */
const LINES = 6;

const styles = StyleSheet.create({
  paper: { paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: space.l, gap: space.s },
  head: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: 48 },
  date: { flex: 1 },
});
