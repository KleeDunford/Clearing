import { SUPPORTER_DAYS } from "@clearing/content/course";
import type { SpotName } from "@clearing/content";
import { supporterToday as words, visitWords } from "@clearing/content/supporter";
import { today } from "@clearing/content/today";
import {
  dayPartFor,
  dropDraft,
  formatDate,
  journalDateFor,
  lineFor,
  patchMain,
  profileOf,
  settingsOf,
} from "@clearing/core";
import { finishVisit, hasPlan, supporterPlan, visitPage } from "@clearing/core/share";
import type { SupporterLead, SupporterRow } from "@clearing/core/share";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, Columns, LinkRow, Screen, T, Written } from "@/components";
import type { IconName } from "@/components";
import { Spot } from "@/components/art";
import { Enter } from "@/components/motion";
import { useData, useNow } from "@/data";
import { gap, space, useDrawing, useRoom, useTheme } from "@/theme";
import { useAnswers } from "./answers";
import type { Answer, OnAnswer } from "./answers";
import { Greeting } from "./greeting";
import { Links } from "./links";
import { TIGHT } from "./main-action";
import { NotDurable } from "./not-durable";
import { Unreadable } from "./unreadable";

type Day = (typeof SUPPORTER_DAYS)[number];

/**
 * Today for someone who cares about a person who finds it hard to let go. It has the head and the
 * foot of everybody's Today. What leads, and what is under it, is in core/share/supporter-today.
 */
export function SupporterToday() {
  const now = useNow();
  const date = journalDateFor(now);
  const { lead, rows } = supporterPlan(useData(), now, SUPPORTER_DAYS);
  const { answerIn, said } = useAnswers();
  const room = useRoom().height;
  const { line } = words;
  return (
    <Screen testID="today" wide>
      <View style={[styles.page, room < TIGHT && styles.tight]}>
        <Greeting
          date={date}
          title={lineFor(today.hello[dayPartFor(now)], date)}
          line={lead.kind === "visit" && lead.isToday ? line.today : line[lead.kind]}
        />
        <NotDurable />
        <Unreadable />
        <Columns>
          <View style={styles.lead}>
            {said("main")}
            <Lead lead={lead} onAnswer={answerIn("main")} />
          </View>
          <Rows rows={rows} />
        </Columns>
        <Links tools={false} />
      </View>
    </Screen>
  );
}

/** The one thing at the top: today's lesson, the next visit, or how the last one went. */
function Lead({ lead, onAnswer }: { lead: SupporterLead<Day>; onAnswer: OnAnswer }) {
  const router = useRouter();
  const data = useData();
  const page = visitPage(data);
  const { lesson, visit, after } = words;
  if (lead.kind === "lesson") {
    const { day, started } = lead;
    return (
      <Main
        label={lesson.heading}
        title={day.title}
        art={day.cards.find((card) => card.spot)?.spot ?? "notebook"}
      >
        <T tone="inkSoft">{lesson.minutes(day.minutes)}</T>
        <Button
          label={started ? lesson.resume : lesson.start}
          onPress={() => router.push(`/course/${day.id}` as Href)}
        />
      </Main>
    );
  }
  if (lead.kind === "after")
    return (
      <Main title={after.title} art="twoCups">
        <T tone="inkSoft">{after.detail}</T>
        <View style={styles.buttons}>
          <Button label={after.write} onPress={() => router.push("/share/visit?after=1" as Href)} />
          <Button
            kind="quiet"
            label={after.skip}
            onPress={() => onAnswer(putAway(profileOf(data)))}
          />
        </View>
      </Main>
    );
  const planned = hasPlan(page);
  // Somebody may see their screen.
  const shown = settingsOf(data).discreet ? "" : page.together;
  return (
    <Main title={visit.title} art="door">
      {lead.when ? <T>{visitWords.on(formatDate(lead.when), page.part)}</T> : null}
      {planned ? shown ? <Written>{shown}</Written> : null : <T tone="inkSoft">{visit.ask}</T>}
      <Button
        label={planned ? visit.open : visit.start}
        onPress={() => router.push("/share/visit")}
      />
    </Main>
  );
}

/** "Nothing to add": the plan goes, and can come back while they are still on Today. */
const putAway = ({ answers, pastVisits }: ReturnType<typeof profileOf>): Answer => ({
  label: words.after.skip,
  said: words.after.skipped,
  rule: (data, now) => [...finishVisit(data, "", now), ...dropDraft(data, "words:visit:after")],
  undo: (data, now) => [patchMain(data, "profile", { answers, pastVisits }, now)],
});

/** The white card, as on everybody's Today. */
function Main({
  label,
  title,
  art,
  children,
}: {
  label?: string;
  title: string;
  art: SpotName;
  children: React.ReactNode;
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
            <T as="heading" style={styles.title}>
              {title}
            </T>
            <Spot name={art} size={card} />
          </View>
        </View>
        {children}
      </Card>
    </Enter>
  );
}

const ICONS: Record<SupporterRow<Day>["kind"], IconName> = {
  fight: "heart",
  visit: "map-pin",
  lesson: "book-open",
  next: "book-open",
  say: "message-circle",
  home: "home",
  showing: "smartphone",
};

function Rows({ rows }: { rows: SupporterRow<Day>[] }) {
  const router = useRouter();
  const { color } = useTheme();
  const page = visitPage(useData());
  const today = journalDateFor(useNow());
  const { lesson, before } = words;
  /** What the row says, and where it goes. */
  const wordsOf = (row: SupporterRow<Day>): { title: string; detail: string; to: string } => {
    switch (row.kind) {
      case "fight":
        return { ...words.fight, to: "/share/fight" };
      case "visit":
        return {
          title: before.title,
          detail:
            page.when && page.when >= today
              ? visitWords.on(formatDate(page.when), page.part)
              : before.detail,
          to: "/share/visit",
        };
      case "lesson":
        return {
          title: lesson.row(row.day.title),
          detail: row.started ? lesson.resume : lesson.minutes(row.day.minutes),
          to: `/course/${row.day.id}`,
        };
      case "next":
        return {
          title: lesson.next(row.day.title),
          detail: lesson.tomorrow,
          to: `/course/${row.day.id}`,
        };
      case "say":
        return { ...words.say, to: "/share" };
      case "home":
        return { ...words.home, to: "/share/home" };
      case "showing":
        return { ...words.showing, to: "/share/showing" };
    }
  };
  return (
    <View role="list">
      {rows.map((row, i) => {
        const { title, detail, to } = wordsOf(row);
        return (
          <View
            key={row.kind}
            role="listitem"
            style={i > 0 && { borderTopWidth: 1, borderTopColor: color.line }}
          >
            <LinkRow
              first
              icon={ICONS[row.kind]}
              title={title}
              detail={detail}
              onPress={() => router.push(to as Href)}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: gap.group },
  tight: { gap: space.l },
  lead: { gap: space.l },
  card: { gap: space.l },
  words: { gap: space.xs },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  title: { flex: 1 },
  buttons: { gap: space.xs },
});
