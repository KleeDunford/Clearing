import { notebookWords } from "@clearing/content/notebook";
import { reflect } from "@clearing/content/reflect";
import { formatDate, ownWordsOn } from "@clearing/core";
import type { Reflection } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { spoken, T, Tap, Taped, Written } from "@/components";
import { Weather } from "@/components/art";
import { useData } from "@/data";
import { space } from "@/theme";
import { Facts, factsHeard, factsOf } from "./facts";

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
  const own = covered ? "" : ownWordsOn(day);
  const facts = factsOf(data, day);
  const hidden = covered && (day.learned || day.reframe) ? notebookWords.covered : null;
  const weather = day.dayRating ? reflect.day.ratings[day.dayRating] : null;
  const date = formatDate(day.id);
  const paper = (
    <Taped tilt={-1} style={styles.paper}>
      <View style={styles.head}>
        <T as="small" tone="inkSoft" style={styles.date}>
          {date}
        </T>
        {day.dayRating ? <Weather day={day.dayRating} size={48} /> : null}
      </View>
      {own ? (
        <Written ruled numberOfLines={LINES}>
          {own}
        </Written>
      ) : hidden ? (
        <T>{hidden}</T>
      ) : (
        <Facts {...facts} />
      )}
    </Taped>
  );
  if (!onPress) return paper;
  const heard = own ? [own] : hidden ? [hidden] : factsHeard(facts);
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken(date, weather, ...heard)}>
      {paper}
    </Tap>
  );
}

/** A long evening is whole on its own page. Here it leaves room for what stands under it. */
const LINES = 6;

const styles = StyleSheet.create({
  paper: { paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: space.l, gap: space.s },
  head: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: 48 },
  date: { flex: 1 },
});
