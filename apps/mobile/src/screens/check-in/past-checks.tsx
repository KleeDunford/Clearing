import { checkInWords } from "@clearing/content/check-in";
import {
  CHECK_IN_QUESTIONS,
  checkInAlso,
  checkInChanges,
  checkInDueOn,
  checkInsOf,
  checkInTrend,
} from "@clearing/core";
import type { CheckIn, CheckInTrend, Data, DateKey } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, More, Screen, Section, Sections, T } from "@/components";
import { gap, space } from "@/theme";
import { Chart } from "../patterns/charts/chart";
import { LevelLine } from "../patterns/charts/level-line";
import { dayName, dayShort } from "../patterns/dates";
import { Fold } from "./fold";
import { Also, Changes } from "./changes";
import { HelpOffer } from "./help-offer";

const { trend: words, past, questions } = checkInWords;

/** The checks so far, each to read again or change, and under them what has changed. */
export function PastChecks({
  data,
  today,
  onCheck,
}: {
  data: Data;
  today: DateKey;
  /** A new one, or the saved one of that day to change. */
  onCheck: (day: DateKey | null) => void;
}) {
  const checks = checkInsOf(data);
  const trend = checkInTrend(data);
  const next = checkInDueOn(data);
  const changed = checkInChanges(data);
  const since = changed ? dayName(changed.since, today) : "";
  return (
    <Screen
      title={checkInWords.title}
      lede={checks.length === 1 ? checkInWords.saved.first : undefined}
      back
    >
      <Sections>
        <HelpOffer data={data} />
        <View role="list" aria-label={past.title}>
          {[...checks].reverse().map((check, i) => (
            <View key={check.id} role="listitem">
              <Fold
                title={dayName(check.journalDate, today)}
                finding={check.note}
                lines={2}
                first={i === 0}
              >
                <Answers check={check} />
                <Button
                  kind="quiet"
                  label={past.change}
                  onPress={() => onCheck(check.journalDate)}
                  style={styles.change}
                />
              </Fold>
            </View>
          ))}
        </View>
        <View style={styles.next}>
          {next !== null && next > today && (
            <T as="small" tone="inkSoft">
              {past.next(dayName(next, today))}
            </T>
          )}
          {data.checkIns[today] ? null : (
            <Button kind="secondary" label={past.again} onPress={() => onCheck(null)} />
          )}
        </View>
        {changed ? (
          <View>
            <Folded title={checkInWords.changed.title(since)}>
              <Changes {...changed} since={since} />
            </Folded>
            <Also also={checkInAlso(data)} today={today} Part={Folded} />
          </View>
        ) : null}
        {trend.ready && <Questions trend={trend} today={today} />}
      </Sections>
    </Screen>
  );
}

const Folded = ({ title, children }: { title: string; children: ReactNode }) => (
  <More label={title}>{children}</More>
);

function Questions({ trend, today }: { trend: CheckInTrend; today: DateKey }) {
  const { points } = trend;
  return (
    <Section title={words.title} note={words.about}>
      <View>
        {trend.questions.map(({ id }, i) => (
          <Fold key={id} title={questions[id].name} finding="" first={i === 0}>
            <Chart
              title={questions[id].name}
              rows={points.map((p) => words.row(dayName(p.journalDate, today), id, p.answers[id]))}
              draw={(width) => (
                <LevelLine
                  // Answers run from 0, the easiest. Easier is drawn higher, like a room that works.
                  values={points.map((p) => 4 - p.answers[id])}
                  low={0}
                  high={4}
                  topWords={words.axis.top}
                  bottomWords={words.axis.bottom}
                  from={dayShort(points[0]!.journalDate, today)}
                  to={dayShort(points.at(-1)!.journalDate, today)}
                  width={width}
                />
              )}
            />
          </Fold>
        ))}
      </View>
    </Section>
  );
}

/** What they answered, in the sentences they picked. */
function Answers({ check }: { check: CheckIn }) {
  return (
    <View style={styles.answers}>
      {CHECK_IN_QUESTIONS.map((id) => (
        <View key={id}>
          <T as="small" tone="inkSoft">
            {questions[id].name}
          </T>
          <T>{questions[id].answers[check.answers[id]]}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  next: { gap: gap.under },
  answers: { gap: space.m },
  change: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
