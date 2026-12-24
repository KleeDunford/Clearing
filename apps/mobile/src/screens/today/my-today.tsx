import { ME_DAYS, SUPPORTER_DAYS } from "@clearing/content/course";
import { ruleIdeas } from "@clearing/content/patterns";
import { today as words } from "@clearing/content/today";
import {
  gladeView,
  isPastMidnight,
  isPutAway,
  journalDateFor,
  letterOnToday,
  lineFor,
  showsHope,
  todayPlan,
  withLeadAsRow,
} from "@clearing/core";
import type { TodayAction } from "@clearing/core";
import { theirPageIsDue } from "@clearing/core/share";
import { useState } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import { Columns, LinkRow, Screen, Section } from "@/components";
import { useData, useNow } from "@/data";
import { Forest } from "@/screens/glade/art/forest";
import { useLessonShown } from "@/screens/learn/use-lesson-shown";
import { useOpen } from "@/screens/tools/use-open";
import { gap, space, useRoom, useWide } from "@/theme";
import { AcrossRow } from "./across-row";
import { useAnswers } from "./answers";
import { useFits } from "./fit";
import { Greeting } from "./greeting";
import { Links } from "./links";
import { MainAction, TIGHT } from "./main-action";
import { NotDurable } from "./not-durable";
import { RightNow } from "./right-now";
import { Beside, Row, Ruled } from "./rows";
import { Unreadable } from "./unreadable";
import { useNoted } from "./use-noted";
import { Visitors } from "./visitors";
import { Wish } from "./wish";
import { wordsFor } from "./words";

const DAYS = [...ME_DAYS, ...SUPPORTER_DAYS];
const HERE = { browser: Platform.OS === "web", ruleIdeas };
/** With fewer rows than this there is room to say who came by. */
const ROWS = 3;
/** A tablet held upright has room under everything for the woods: what is over them, in px. */
const ABOVE = 960;

const keyOf = (a: TodayAction) =>
  `${a.kind} ${"id" in a ? a.id : a.kind === "goingOut" ? a.it.id : ""}`;

/** Today: one thing that leads, help for this minute, and at most three quiet rows. */
export function MyToday() {
  const data = useData();
  const now = useNow();
  const { height } = useWindowDimensions();
  const { scale, height: room } = useRoom();
  const { wide } = useWide();
  // On a phone the parts are closer, so that "Right now" is always on the first screen.
  const between = wide ? gap.group : room < TIGHT ? space.l : 20;
  const open = useOpen();
  const { answerIn, said } = useAnswers();
  const [all, setAll] = useState(false);
  const date = journalDateFor(now);
  const plan = todayPlan(data, now, DAYS, HERE);
  useNoted(plan);
  const answered = said("main");
  const { more, waiting } = answered ? withLeadAsRow(plan) : plan;
  const { mood, primary, dayPart } = plan;
  useLessonShown([primary, ...more].find((a) => a.kind === "lesson")?.dayId);
  const glade = gladeView(data, date);
  // In the middle of a sort that is the one thing here.
  const sorting = primary.kind === "place" && primary.running;
  // Their page about somebody else has something for today. It waits while a day is hard.
  const across = !sorting && mood !== "hard" && theirPageIsDue(data, now);
  const visits =
    more.length + Number(across) < ROWS && !sorting && !isPutAway(data, "visitors", date)
      ? glade.unseen
      : [];
  // The day is written, or it was a hard one: the place itself, and nothing to start.
  const resting = mood === "done" || mood === "hard";
  // Once the day is written, the title says so and there is no card.
  const closed = resting && !!data.reflections[date];

  // The day in their letter, unless the card says it.
  const onCard = primary.kind === "visit" || primary.kind === "quietLetter";
  const letter = onCard && !answered ? null : letterOnToday(data, date);
  const fits = useFits({
    rows: plan.helpNow.length,
    wish: showsHope(data),
    letter: !!letter,
  });
  const rightNow = <RightNow items={plan.helpNow} onOpen={open} />;
  const row = (action: TodayAction, i: number) => (
    <Row
      key={keyOf(action)}
      action={action}
      first={i === 0}
      onOpen={open}
      onAnswer={answerIn("rows")}
    />
  );
  const alsoHere =
    more.length || across || visits.length || said("rows") ? (
      <Section title={words.moreTitle}>
        {said("rows")}
        <View role="list">
          {more.map(row)}
          {across ? (
            <Ruled first={!more.length}>
              <Beside end={null}>
                <AcrossRow to="helping" />
              </Beside>
            </Ruled>
          ) : null}
          <Visitors visits={visits} first={!more.length && !across} onAnswer={answerIn("rows")} />
          {waiting.length ? (
            <Ruled>
              <LinkRow
                first
                quiet
                title={words.waitingMore(waiting.length)}
                right={all ? "chevron-up" : "chevron-down"}
                expanded={all}
                onPress={() => setAll(!all)}
              />
            </Ruled>
          ) : null}
          {all ? waiting.map((action) => row(action, 1)) : null}
        </View>
      </Section>
    ) : null;
  // The rest of the day is theirs when nothing is asked, and nobody has to hear it after a hard sort.
  const quiet = primary.kind === "rest" && (more.length > 0 || mood === "hard");
  const lead =
    answered ??
    (closed || quiet ? null : (
      <MainAction action={primary} fits={fits} onOpen={open} onAnswer={answerIn("main")} />
    ));
  const upright = wide && height >= ABOVE + 180 * scale && !resting;
  // In two columns the rows are beside the card and "Right now", which is there when there are none.
  const beside = wide && !!lead && !alsoHere;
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
      <View style={{ gap: between }}>
        <Greeting
          date={date}
          when={isPastMidnight(now) ? words.still(date) : undefined}
          title={closed ? wordsFor(primary, data).title : lineFor(words.hello[dayPart], date)}
          line={closed || mood === "day" || mood === "done" ? undefined : words.line[mood]}
        >
          <Wish today={date} letter={letter} />
        </Greeting>
        <NotDurable />
        <Unreadable />
        <Columns between={between}>
          <View style={{ gap: between }}>
            {lead}
            {beside ? null : rightNow}
          </View>
          {beside ? rightNow : (alsoHere ?? <View />)}
        </Columns>
        <Links />
        {upright ? (
          <Forest
            height={Math.min(height - ABOVE, 360)}
            areas={["glade", ...glade.parts]}
            spring={glade.spring}
            torn="round"
          />
        ) : null}
      </View>
    </Screen>
  );
}
