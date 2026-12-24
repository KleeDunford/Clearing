import { courseDays, SUPPORTER_DAYS } from "@clearing/content/course";
import type { SpotName } from "@clearing/content";
import { history } from "@clearing/content/history";
import { learnWords } from "@clearing/content/learn";
import type { SupporterWords } from "@clearing/content/supporter";
import { today as words } from "@clearing/content/today";
import {
  dayPartFor,
  dropDraft,
  formatDate,
  isPastMidnight,
  journalDateFor,
  lineFor,
  patchMain,
  profileOf,
  settingsOf,
} from "@clearing/core";
import type { Profile } from "@clearing/core";
import {
  hasPlan,
  hideNames,
  hidingWasOffered,
  livesTogether,
  offersHiding,
  sayHowVisitWent,
  sayLiveTogether,
  supporterPlan,
  visitPage,
  weekFrom,
} from "@clearing/core/share";
import type { LiveTogether, SupporterLead, SupporterRow } from "@clearing/core/share";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Columns, LinkRow, Screen, Section, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { Enter } from "@/components/motion";
import { commit, store, useData, useNow } from "@/data";
import { ownDrawing } from "@/screens/learn/lessons";
import { useTheirWords } from "@/screens/share/words";
import { now as clock } from "@/services/clock";
import { gap, space, useDrawing, useRoom } from "@/theme";
import { AcrossRow } from "./across-row";
import { useAnswers } from "./answers";
import type { Answer, OnAnswer } from "./answers";
import { Greeting } from "./greeting";
import { Links } from "./links";
import { TIGHT } from "./main-action";
import { NotDurable } from "./not-durable";
import { Ruled } from "./rows";
import { Unreadable } from "./unreadable";

type Day = (typeof SUPPORTER_DAYS)[number];

/**
 * Today for someone who cares about a person who finds it hard to let go. It has the head, the card,
 * the rows and the foot of everybody's Today. What leads, and what is under it, is in
 * core/share/supporter-today.
 */
export function SupporterToday() {
  const data = useData();
  const now = useNow();
  const date = journalDateFor(now);
  const { lead, rows } = supporterPlan(data, now, SUPPORTER_DAYS);
  const { answerIn, said } = useAnswers();
  const tight = useRoom().height < TIGHT;
  return (
    <Screen testID="today" wide>
      <View style={[styles.page, tight && styles.tight]}>
        <Greeting
          date={date}
          when={isPastMidnight(now) ? words.still(date) : undefined}
          title={lineFor(words.hello[dayPartFor(now)], date)}
        />
        <NotDurable />
        <Unreadable />
        <Columns>
          <View style={styles.lead}>
            {said("main")}
            <Lead lead={lead} onAnswer={answerIn("main")} />
            {said("rows")}
            {offersHiding(data, now) ? <Hiding onAnswer={answerIn("rows")} /> : null}
          </View>
          <Section title={words.moreTitle}>
            <View role="list">
              {rows.map((row, i) => (
                <Ruled key={row.kind} first={!i}>
                  {row.kind === "own" ? <AcrossRow to="own" /> : <Row row={row} />}
                </Ruled>
              ))}
            </View>
          </Section>
        </Columns>
        <Links tools={false} />
      </View>
    </Screen>
  );
}

/** One line under the card, on the day they said they live together, and on no other. */
function Hiding({ onAnswer }: { onAnswer: OnAnswer }) {
  const { ask, button, said } = useTheirWords().today.hiding;
  useEffect(() => void commit(hidingWasOffered(store.getData(), clock())), []);
  return (
    <View style={styles.hiding}>
      <T as="small" tone="inkSoft">
        {ask}
      </T>
      <Button
        kind="quiet"
        label={button}
        onPress={() =>
          onAnswer({
            label: button,
            said,
            rule: (data, now) => hideNames(data, true, now),
            undo: (data, now) => hideNames(data, false, now),
          })
        }
        style={styles.hide}
      />
    </View>
  );
}

/** Somebody may see their screen, and it may be the person all of this is about. */
const useQuiet = () => settingsOf(useData()).discreet;

/** The lesson in the words for them. The plan has the one with the same id. */
const useDay = () => {
  const days = courseDays(livesTogether(useData()));
  return ({ id }: Day) => days[id]!;
};

/** The one thing at the top. */
function Lead({ lead, onAnswer }: { lead: SupporterLead<Day>; onAnswer: OnAnswer }) {
  const router = useRouter();
  const go = (to: string) => () => router.push(to as Href);
  const data = useData();
  const quiet = useQuiet();
  const theirs = useTheirWords();
  const dayFor = useDay();
  const { liveTogether, visit, after, lookBack } = theirs.today;
  switch (lead.kind) {
    case "liveTogether": {
      const answer = (key: LiveTogether) => () =>
        onAnswer(saidSo(key, liveTogether[key === "skipped" ? "skip" : key], theirs));
      return (
        <Main title={liveTogether.title} detail={liveTogether.detail} art="door">
          <View>
            <View style={styles.pair}>
              <Button
                kind="secondary"
                label={liveTogether.yes}
                onPress={answer("yes")}
                style={styles.half}
              />
              <Button
                kind="secondary"
                label={liveTogether.no}
                onPress={answer("no")}
                style={styles.half}
              />
            </View>
            <Button
              kind="quiet"
              label={liveTogether.skip}
              onPress={answer("skipped")}
              style={styles.skip}
            />
          </View>
        </Main>
      );
    }
    case "lesson": {
      const { started } = lead;
      const day = dayFor(lead.day);
      return (
        <Main
          label={quiet ? undefined : lessonLabel(day, started)}
          title={quiet ? theirs.today.quiet.lesson : day.title}
          detail={quiet ? undefined : day.summary}
          art={ownDrawing(day)}
        >
          <Button
            label={started ? learnWords.resume : learnWords.start}
            onPress={go(`/course/${day.id}`)}
          />
        </Main>
      );
    }
    case "after":
      return (
        <Main title={after.title} detail={after.detail} art="twoCups">
          <View style={styles.buttons}>
            <Button label={after.write} onPress={go("/share/visit?after=1")} />
            <Button
              kind="quiet"
              label={after.skip}
              onPress={() => onAnswer(putAway(profileOf(data), after))}
              style={styles.skip}
            />
          </View>
        </Main>
      );
    case "newPage":
      return (
        <Main
          title={quiet ? theirs.today.quiet.visit : visit.title}
          detail={quiet ? undefined : visit.ask}
          art={theirs.art.visit}
        >
          <Button label={visit.anew} onPress={go("/share/visit?new=1")} />
        </Main>
      );
    case "lookBack":
      return (
        <Main title={lookBack.title} detail={lookBack.detail} art="lamp">
          <Button label={lookBack.start} onPress={go(`/reflect/${lead.date}`)} />
        </Main>
      );
    case "visit": {
      const page = visitPage(data);
      const planned = hasPlan(page);
      const day = dayOf(lead, page.part, theirs);
      const nothing = !page.together && !day;
      return (
        <Main
          title={quiet ? theirs.today.quiet.visit : visit.title}
          detail={quiet ? undefined : day || (nothing ? visit.ask : undefined)}
          art={theirs.art.visit}
        >
          {page.together && !quiet ? <Written>{page.together}</Written> : null}
          <Button
            label={planned ? visit.open : visit.start}
            onPress={go(planned ? "/share/visit" : "/share/visit?write=1")}
          />
        </Main>
      );
    }
  }
}

const lessonLabel = (day: Day, started: boolean) =>
  started ? learnWords.now.inProgress : learnWords.now.open(day.minutes);

type PageLead = Extract<SupporterRow<Day>, { kind: "visit" }>;
/** "Today, in the morning", or the whole date. Blank for a page with no day on it. */
const dayOf = (
  { when, stage }: PageLead,
  part: ReturnType<typeof visitPage>["part"],
  { visit }: SupporterWords,
) =>
  stage === "today" && when
    ? visit.onToday(part)
    : when
      ? visit.on(formatDate(when), part)
      : undefined;

/** Whether they live together. It can be taken back while they are still on Today. */
const saidSo = (key: LiveTogether, label: string, { today }: SupporterWords): Answer => ({
  label,
  said: today.liveTogether.said[key],
  rule: (data, now) => sayLiveTogether(data, key, now),
  undo: (data, now) => sayLiveTogether(data, undefined, now),
});

/** "Nothing to add": it isn't asked again. It can be, while they are still on Today. */
const putAway = (
  { answers, pastVisits }: Profile,
  { skip, skipped }: SupporterWords["today"]["after"],
): Answer => ({
  label: skip,
  said: skipped,
  rule: (data, now) => [...sayHowVisitWent(data, "", now), ...dropDraft(data, "words:visit:after")],
  undo: (data, now) => [patchMain(data, "profile", { answers, pastVisits }, now)],
});

/** The white card, laid out as on everybody's Today. */
function Main({
  label,
  title,
  detail,
  art,
  children,
}: {
  label?: string;
  title: string;
  detail?: string;
  art: SpotName;
  children: ReactNode;
}) {
  const { card } = useDrawing();
  return (
    <Enter key={title}>
      <Card style={styles.card}>
        <View style={styles.words}>
          {label ? (
            <T as="label" tone="brand">
              {label}
            </T>
          ) : null}
          <View style={styles.top}>
            <View style={styles.text}>
              <T as="heading">{title}</T>
              {detail ? <T tone="inkSoft">{detail}</T> : null}
            </View>
            <Spot name={art} size={card} />
          </View>
        </View>
        {children}
      </Card>
    </Enter>
  );
}

/** What a row says, and where it goes. The drawing is the one its own page has. */
function Row({ row }: { row: Exclude<SupporterRow<Day>, { kind: "own" }> }) {
  const router = useRouter();
  const quiet = useQuiet();
  const theirs = useTheirWords();
  const dayFor = useDay();
  const data = useData();
  const page = visitPage(data);
  const { today } = theirs;
  const line = (() => {
    switch (row.kind) {
      case "visit": {
        const { visit } = today;
        const planned = hasPlan(page);
        const been = row.stage === "after" || row.stage === "over";
        const from = been && weekFrom(data);
        const day = from ? theirs.visit.from(formatDate(from)) : dayOf(row, page.part, theirs);
        return {
          title: been ? visit.been : visit.title,
          own: page.together || undefined,
          detail: day ?? (page.together ? undefined : visit.detail),
          spot: theirs.art.visit,
          to: planned ? "/share/visit" : "/share/visit?write=1",
        };
      }
      case "lesson":
      case "next": {
        const day = dayFor(row.day);
        return {
          title: day.title,
          detail: row.kind === "next" ? today.lesson.next : lessonLabel(day, row.started),
          spot: ownDrawing(day),
          to: `/course/${day.id}`,
        };
      }
      case "lookBack":
        return { ...today.lookBack, spot: "lamp" as const, to: `/reflect/${row.date}` };
      case "fight":
        return { ...today.fight, spot: "wave" as const, to: "/share/fight" };
      case "throwing":
        return { ...today.throwing, spot: "hands" as const, to: "/share/throwing" };
      case "say":
        return { ...today.say, spot: "chairs" as const, to: "/share" };
      case "home":
        return { ...today.home, spot: "nightLight" as const, to: "/share/home" };
      case "days":
        return { title: history.title, spot: "notebook" as const, to: "/history" };
    }
  })();
  const { to, spot, title } = line;
  const detail = "detail" in line ? line.detail : undefined;
  const shown =
    quiet && row.kind !== "lookBack" && row.kind !== "days"
      ? { title: today.quiet[row.kind] }
      : { title, detail, own: "own" in line ? line.own : undefined };
  return <LinkRow first spot={spot} {...shown} onPress={() => router.push(to as Href)} />;
}

const styles = StyleSheet.create({
  page: { gap: gap.group },
  tight: { gap: space.l },
  lead: { gap: space.l },
  card: { gap: space.l },
  words: { gap: space.xs },
  top: { flexDirection: "row", alignItems: "flex-start", gap: space.m },
  text: { flex: 1, gap: space.xs },
  buttons: { gap: space.xs },
  // It brings air of its own.
  skip: { marginBottom: -10 },
  hiding: { alignItems: "flex-start" },
  hide: { paddingHorizontal: 0 },
  pair: { flexDirection: "row", gap: space.s },
  half: { flex: 1, paddingHorizontal: space.s },
});
