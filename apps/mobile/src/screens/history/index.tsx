import { history } from "@clearing/content/history";
import { formatDate, reflectionsByMonth } from "@clearing/core";
import type { Reflection } from "@clearing/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Empty, More, Notice, Screen, T } from "@/components";
import { useData } from "@/data";
import { space } from "@/theme";
import { DayRow } from "./day-row";

/** Newer months lie open. Older ones are folded under their name, so a long year stays findable. */
const OPEN_MONTHS = 2;

/** Every look-back they have, newest first. The days between are not shown, and nothing is counted. */
export function HistoryScreen() {
  const router = useRouter();
  const { removed } = useLocalSearchParams<{ removed?: string }>();
  const data = useData();
  const months = reflectionsByMonth(data);
  // Until it is written again, the day they deleted is confirmed as gone.
  const gone =
    removed && !data.reflections[removed] ? <Notice kind="good">{history.removed}</Notice> : null;

  if (!months.length)
    return (
      <Screen title={history.title} back>
        {gone}
        <Empty art="notebook" title={history.empty.title} body={history.empty.body}>
          <Button label={history.empty.button} onPress={() => router.push("/reflect/today")} />
        </Empty>
      </Screen>
    );
  return (
    <Screen title={history.title} lede={history.body} back>
      {gone}
      {months.map(({ month, days }, i) => {
        const name = formatDate(`${month}-01`, { month: "long", year: "numeric" });
        return i < OPEN_MONTHS ? (
          <View key={month} style={styles.month}>
            <T as="heading">{name}</T>
            <Days days={days} />
          </View>
        ) : (
          <More key={month} label={name}>
            <Days days={days} />
          </More>
        );
      })}
    </Screen>
  );
}

const Days = ({ days }: { days: Reflection[] }) => (
  <View>
    {days.map((day) => (
      <DayRow key={day.id} day={day} />
    ))}
  </View>
);

const styles = StyleSheet.create({ month: { marginTop: space.s } });
