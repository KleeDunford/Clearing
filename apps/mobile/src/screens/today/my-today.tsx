import { ME_DAYS, SUPPORTER_DAYS } from "@clearing/content/course";
import { today as words } from "@clearing/content/today";
import { formatDate, gladeView, journalDateFor, lineFor, todayPlan } from "@clearing/core";
import type { TodayAction, TodayPlan } from "@clearing/core";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Columns, Screen, Section, Sections, T } from "@/components";
import { useData, useNow } from "@/data";
import { Forest } from "@/screens/glade/art/forest";
import { useOpen } from "@/screens/tools/use-open";
import { gap, space, useRoom } from "@/theme";
import { useAnswers } from "./answers";
import { HelpCorner, Links } from "./links";
import { MainAction, TIGHT } from "./main-action";
import { NotDurable } from "./not-durable";
import { Offer } from "./offer";
import { RightNow } from "./right-now";
import { Rows } from "./rows";
import { Unreadable } from "./unreadable";
import { Visitors } from "./visitors";
import { wordsFor } from "./words";

const DAYS = [...ME_DAYS, ...SUPPORTER_DAYS];

/** What sits right under the main thing: something unsafe, half-done, or due. The rest comes last. */
const CLOSE: readonly TodayAction["kind"][] = [
  "safety",
  "place",
  "yesterday",
  "waiting",
  "maybe",
  "letGo",
  "endedUp",
];
/** Tonight's look-back too, once some of it is written or the evening has come. */
const isClose = (a: TodayAction, evening: boolean) =>
  CLOSE.includes(a.kind) || (a.kind === "lookBack" && (evening || !!a.started));
/** More than this on one page is a list to get through. A question asked now and then waits. */
const PLENTY = 6;
const ROWS_BEFORE_VISITORS = 3;

/** Today: one thing to do, what is close to it, help for this minute, and a short rest. */
export function MyToday() {
  const data = useData();
  const now = useNow();
  const { height } = useWindowDimensions();
  const { scale, height: room } = useRoom();
  const date = journalDateFor(now);
  const plan = todayPlan(data, now, DAYS);
  const { answerIn, said } = useAnswers();
  const open = useOpen();
  const glade = gladeView(data, date);
  // The day is written, or it was a hard one: the place itself, and nothing to start.
  const written = !!data.reflections[date];
  const resting = plan.mood === "done" || plan.mood === "hard";
  const evening = plan.dayPart === "evening";
  const close = plan.more.filter((a) => isClose(a, evening));
  const rest = plan.more.filter((a) => !isClose(a, evening));
  // Who came by waits for a page with room: about seven things are enough for one look.
  const visits = plan.more.length < ROWS_BEFORE_VISITORS ? glade.unseen : [];
  const things = 1 + plan.more.length + plan.helpNow.length + (visits.length ? 1 : 0);
  const mayAsk = plan.mood !== "first" && plan.mood !== "hard" && things <= PLENTY;
  // With nothing over it, the help for this minute moves up, so a wide page isn't empty on the left.
  const bare = resting && written && !close.length && !said("main") && !said("rows");
  const rightNow = <RightNow items={plan.helpNow} onOpen={open} />;
  return (
    <Screen
      testID="today"
      wide
      hero={
        resting ? (
          <Forest
            height={Math.round(Math.min(Math.max(height - 560 * scale, height * 0.2), 420))}
            areas={["glade", ...glade.parts]}
            spring={glade.spring}
          />
        ) : undefined
      }
    >
      <View style={[styles.page, room < TIGHT && styles.tight]}>
        <Greeting plan={plan} date={date} title={resting && written} />
        <NotDurable />
        <Unreadable />
        <Columns>
          {bare ? (
            rightNow
          ) : (
            <View style={styles.column}>
              {said("main")}
              {/* Once the day is written, the title has said it. */}
              {resting && written ? null : (
                <MainAction action={plan.primary} onOpen={open} onAnswer={answerIn("main")} />
              )}
              {said("rows")}
              <Rows actions={close} onOpen={open} onAnswer={answerIn("rows")} />
            </View>
          )}
          <Sections>
            {bare ? null : rightNow}
            {rest.length || visits.length || said("rest") ? (
              <Section title={words.moreTitle}>
                {said("rest")}
                <View>
                  <Rows actions={rest} onOpen={open} onAnswer={answerIn("rest")} />
                  <Visitors visits={visits} first={!rest.length} />
                </View>
              </Section>
            ) : null}
            {mayAsk && <Offer key={date} today={date} dayDone={resting} />}
          </Sections>
        </Columns>
        <Links />
      </View>
    </Screen>
  );
}

/** The top of the page, like a diary: the date, a greeting and one line. Help sits in the corner. */
function Greeting({ plan, date, title }: { plan: TodayPlan; date: string; title: boolean }) {
  const data = useData();
  // On a small screen, or with big words, the one thing to do comes sooner than a kind word.
  const roomy = useRoom().height >= 600;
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
        {title ? wordsFor(plan.primary, data).title : lineFor(words.hello[plan.dayPart], date)}
      </T>
      {roomy || title ? <T tone="inkSoft">{lineFor(words.line[plan.mood], date)}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: gap.group },
  tight: { gap: space.l },
  column: { gap: space.l },
  greeting: { gap: space.xs },
  top: { flexDirection: "row", alignItems: "center", gap: space.s },
  date: { flex: 1 },
});
