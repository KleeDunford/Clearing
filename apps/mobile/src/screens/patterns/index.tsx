import { checkInWords } from "@clearing/content/check-in";
import { patternWords } from "@clearing/content/patterns";
import {
  checkInDue,
  checkInsOf,
  checkInTrend,
  feelingsAround,
  guessVsReal,
  headline,
  list,
  practiceOverTime,
  roomsOverTime,
  whatPulls,
  whenItComesIn,
} from "@clearing/core";
import type { Data, DateKey, Headline } from "@clearing/core";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Empty, HelpCorner, RowCard, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { useData, useToday } from "@/data";
import { space } from "@/theme";
import { FeelingsSection } from "./feelings";
import { GuessSection } from "./guess";
import { HelpedSection, helpfulThoughts, thought } from "./helped";
import { PracticeSection } from "./practice";
import { PullsSection } from "./pulls";
import { RoomsSection } from "./rooms";
import { Section } from "./section";
import { stillWaiting, WaitingList } from "./waiting";
import { readyParts, WhenSection } from "./when";

/** What the person's own notes show them, the most useful first. */
export function PatternsScreen() {
  const data = useData();
  const today = useToday();
  const router = useRouter();
  const written = ["pauses", "sorts", "reflections", "roomRatings"] as const;

  if (!written.some((name) => list(data, name).length))
    return (
      <Screen title={patternWords.title} end={<HelpCorner />}>
        <Empty art="seedling" title={patternWords.empty.title} body={patternWords.empty.body}>
          <Button
            label={patternWords.empty.button}
            onPress={() => router.push({ pathname: "/reflect/[date]", params: { date: "today" } })}
          />
        </Empty>
        <CheckInRow data={data} today={today} />
      </Screen>
    );
  return <Written data={data} today={today} />;
}

function Written({ data, today }: { data: Data; today: DateKey }) {
  const shown = useMemo(() => {
    const guess = guessVsReal(data);
    const when = whenItComesIn(data, today);
    const feelings = feelingsAround(data, today);
    const practice = practiceOverTime(data);
    const lines = headline(data, today);
    const said = lines[0]?.code;
    return {
      lines,
      waiting: stillWaiting(data, today),
      sections: [
        guess.ready && <GuessSection key="guess" pattern={guess} today={today} said={said} />,
        readyParts(when).length > 0 && <WhenSection key="when" when={when} />,
        whatPulls(data, today, 90).ready && <PullsSection key="pulls" data={data} today={today} />,
        helpfulThoughts(data).length > 0 && <HelpedSection key="helped" data={data} />,
        feelings.ready && <FeelingsSection key="feelings" feelings={feelings} />,
        roomsOverTime(data).some((r) => r.line.ready) && (
          <RoomsSection key="rooms" data={data} today={today} />
        ),
        practice.ready && (
          <PracticeSection
            key="practice"
            weeks={practice.weeks}
            total={practice.total}
            today={today}
            totalSaid={said === "weeks"}
          />
        ),
      ].filter((section) => section !== false),
    };
  }, [data, today]);
  const { lines, waiting, sections } = shown;

  if (!sections.length)
    return (
      <Screen title={patternWords.title} end={<HelpCorner />}>
        <View style={styles.page}>
          <View style={styles.early}>
            <Spot name="seedling" size={112} />
            <T as="title" center>
              {patternWords.early.title}
            </T>
            <T tone="inkSoft" center>
              {patternWords.early.body}
            </T>
          </View>
          <WaitingList items={waiting} />
          <CheckInRow data={data} today={today} />
        </View>
      </Screen>
    );

  return (
    <Screen title={patternWords.title} end={<HelpCorner />}>
      <View style={styles.page}>
        {lines.length ? <Headlines data={data} lines={lines} /> : <T>{patternWords.intro}</T>}
        {sections}
        <CheckInRow data={data} today={today} />
        {waiting.length > 0 && (
          <Section title={patternWords.waiting.title}>
            <WaitingList items={waiting} />
          </Section>
        )}
      </View>
    </Screen>
  );
}

/** One or two sentences, in the largest type on the page. */
function Headlines({ data, lines }: { data: Data; lines: Headline[] }) {
  const router = useRouter();
  const say = (h: Headline) =>
    patternWords.headline(
      h,
      h.code === "roomBetter"
        ? data.rooms[h.roomId]?.name
        : h.code === "helped"
          ? thought(data, h.reframeId)?.title
          : undefined,
    );
  return (
    <View style={styles.headline}>
      <T as="label" tone="inkQuiet">
        {patternWords.source}
      </T>
      {lines.map((h, i) => (
        <T
          key={h.code}
          as={i ? "heading" : "title"}
          tone={i ? "inkSoft" : "ink"}
          accessibilityRole={i ? "text" : "header"}
        >
          {say(h)}
        </T>
      ))}
      {lines.some((h) => h.code === "weekday" && h.isToday) && (
        <Button
          kind="secondary"
          label={patternWords.openPause}
          onPress={() => router.push("/pause")}
        />
      )}
    </View>
  );
}

/** The monthly check lives on its own page. It joins this one when the first is due. */
function CheckInRow({ data, today }: { data: Data; today: DateKey }) {
  const router = useRouter();
  const { due, trend } = checkInWords;
  const isDue = checkInDue(data, today);
  if (!isDue && !checkInsOf(data).length) return null;
  const detail = isDue ? due.detail : checkInTrend(data).ready ? trend.title : undefined;
  return (
    <RowCard
      icon="calendar"
      title={due.title}
      detail={detail}
      onPress={() => router.push("/check-in")}
    />
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xxl + space.m },
  headline: { gap: space.m },
  early: { alignItems: "center", gap: space.m },
});
