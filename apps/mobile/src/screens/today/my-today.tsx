import { ME_DAYS, SUPPORTER_DAYS } from "@clearing/content/course";
import { today as words } from "@clearing/content/today";
import { formatDate, gladeView, journalDateFor, lineFor, todayPlan } from "@clearing/core";
import type { TodayPlan } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Screen, T } from "@/components";
import { useData, useNow } from "@/data";
import { space } from "@/theme";
import { GladePicture } from "./glade-picture";
import { useLetGo } from "./let-go";
import { HelpCorner, Links } from "./links";
import { MainAction } from "./main-action";
import { MoreToDo } from "./more";
import { NotDurable } from "./not-durable";
import { Offer } from "./offer";
import { RightNow } from "./right-now";
import { Unreadable } from "./unreadable";
import { useSteady } from "./use-steady";
import { Visitors } from "./visitors";
import { wordsFor } from "./words";

const DAYS = [...ME_DAYS, ...SUPPORTER_DAYS];

/** Today: one thing to do, help for this minute, and a few quieter things under it. */
export function MyToday() {
  const data = useData();
  const now = useNow();
  const date = journalDateFor(now);
  const plan = todayPlan(data, now, DAYS);
  const router = useRouter();
  const steady = useSteady();
  const letGo = useLetGo(steady);
  // An answer about a let-go pile brings something else under the finger. A second tap is let go.
  const open = (route: string) => steady(() => router.push(route as Href));
  const glade = gladeView(data, date);
  const done = plan.mood === "done";
  const settled = plan.mood !== "first";
  return (
    <Screen testID="today">
      <View style={styles.page}>
        {done && (
          <GladePicture others={625} areas={["glade", ...glade.parts]} spring={glade.spring} />
        )}
        <Greeting plan={plan} date={date} />
        <NotDurable />
        <Unreadable />
        {letGo.said("main")}
        {!done && (
          <MainAction action={plan.primary} onOpen={open} onLetGo={letGo.answerIn("main")} />
        )}
        {done && <Visitors visits={glade.unseen} />}
        <RightNow items={plan.helpNow} onOpen={open} />
        {!done && <Visitors visits={glade.unseen} />}
        <MoreToDo
          actions={plan.more}
          onOpen={open}
          onLetGo={letGo.answerIn("list")}
          said={letGo.said("list")}
        />
        {settled && <Offer key={date} today={date} dayDone={done} />}
        <Links />
      </View>
    </Screen>
  );
}

/** The top of the page, like a diary: the date, a greeting and one line. Help sits in the corner. */
function Greeting({ plan, date }: { plan: TodayPlan; date: string }) {
  return (
    <View style={styles.greeting}>
      <View style={styles.top}>
        <T as="small" tone="inkQuiet" style={styles.date}>
          {/* When it needs two lines, the number stays with its month. */}
          {formatDate(date).replace(/ (?=\d+$)/, "\u00a0")}
        </T>
        <HelpCorner />
      </View>
      <T as="display">
        {plan.mood === "done"
          ? wordsFor(plan.primary).title
          : lineFor(words.hello[plan.dayPart], date)}
      </T>
      <T tone="inkSoft">{lineFor(words.line[plan.mood], date)}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xl + 4 },
  greeting: { gap: space.xs },
  top: { flexDirection: "row", alignItems: "center", gap: space.s },
  date: { flex: 1 },
});
