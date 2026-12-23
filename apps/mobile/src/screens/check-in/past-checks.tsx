import { checkInWords } from "@clearing/content/check-in";
import { CHECK_IN_QUESTIONS, checkInDueOn, checkInsOf, checkInTrend } from "@clearing/core";
import type { CheckIn, CheckInTrend, Data, DateKey } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Screen, T } from "@/components";
import { space } from "@/theme";
import { Chart } from "../patterns/charts/chart";
import { LevelLine } from "../patterns/charts/level-line";
import { dayName, dayShort, monthName } from "../patterns/dates";
import { Fold, Section } from "../patterns/section";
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
  onCheck: () => void;
}) {
  const checks = checkInsOf(data);
  const trend = checkInTrend(data);
  const next = checkInDueOn(data);
  return (
    <Screen
      title={words.title}
      lede={trend.ready ? words.about : words.waiting(trend.need - trend.have)}
      back
    >
      <View style={styles.page}>
        <HelpOffer data={data} />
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
              </Fold>
            ))}
          </View>
          {next !== null && next > today && (
            <T as="small" tone="inkSoft">
              {past.next(dayName(next, today))}
            </T>
          )}
          <Button
            kind="secondary"
            label={data.checkIns[today] ? past.changeToday : past.again}
            onPress={onCheck}
          />
        </Section>
      </View>
    </Screen>
  );
}

function Questions({ trend, today }: { trend: CheckInTrend; today: DateKey }) {
  const { points, since } = trend;
  const open = (trend.questions.find((q) => q.change !== "same") ?? trend.questions[0]!).id;
  return (
    <View style={styles.questions}>
      <View>
        {trend.questions.map(({ id, change }, i) => (
          <Fold
            key={id}
            title={questions[id].name}
            finding={words.change(id, change, monthName(since, today))}
            startOpen={id === open}
            first={i === 0}
          >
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
      <T as="small" tone="inkSoft">
        {words.small}
      </T>
    </View>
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
  page: { gap: space.xxl, paddingTop: space.s },
  questions: { gap: space.l },
  answers: { gap: space.m },
});
