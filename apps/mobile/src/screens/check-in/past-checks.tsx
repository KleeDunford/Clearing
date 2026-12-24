import { checkInWords } from "@clearing/content/check-in";
import {
  CHECK_IN_QUESTIONS,
  checkInChanges,
  checkInDueOn,
  checkInsOf,
  checkInTrend,
} from "@clearing/core";
import type { CheckIn, CheckInTrend, Data, DateKey } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Screen, Section, Sections, T } from "@/components";
import { space } from "@/theme";
import { Chart } from "../patterns/charts/chart";
import { LevelLine } from "../patterns/charts/level-line";
import { dayName, dayShort } from "../patterns/dates";
import { Fold } from "../patterns/section";
import { Also, Changes } from "./changes";
import { HelpOffer } from "./help-offer";

const { trend: words, past, questions } = checkInWords;

/** The checks so far: what has changed, one question at a time, and each check to read again. */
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
      lede={
        changed
          ? checkInWords.changed.title(since)
          : checks.length === 1
            ? checkInWords.saved.first
            : undefined
      }
      back
    >
      <Sections>
        <HelpOffer data={data} />
        {changed ? <Changes {...changed} since={since} /> : null}
        <Also data={data} today={today} />
        {trend.ready && <Questions trend={trend} today={today} />}
        <Section title={past.title}>
          <View>
            {[...checks].reverse().map((check, i) => (
              <Fold
                key={check.id}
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
            ))}
          </View>
          {next !== null && next > today && (
            <T as="small" tone="inkSoft">
              {past.next(dayName(next, today))}
            </T>
          )}
          {data.checkIns[today] ? null : (
            <Button kind="secondary" label={past.again} onPress={() => onCheck(null)} />
          )}
        </Section>
      </Sections>
    </Screen>
  );
}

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
  answers: { gap: space.m },
  change: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
