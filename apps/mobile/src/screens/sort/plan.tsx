import { canContinueSort, planDates, sortNext, sortSkip } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { sortWords, wayLabels } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { Button, Chips } from "@/components";
import { useToday } from "@/data";
import { DateChoice } from "@/screens/maybe/date-choice";
import { space } from "@/theme";
import { Question } from "./question";
import type { StepProps } from "./session";

const words = sortWords.plan;

export function PlanStep({ draft: { plan }, edit }: StepProps) {
  const today = useToday();
  if (!plan) return null;
  const dates = planDates(today);
  return (
    <View style={styles.step}>
      <Question label={words.wayLabel}>
        <Chips
          single
          label={words.wayLabel}
          options={toOptions(wayLabels)}
          value={[plan.way]}
          onChange={([way]) => way && edit({ plan: { ...plan, way } })}
        />
      </Question>
      <Question label={words.whenLabel}>
        <DateChoice
          label={words.whenLabel}
          choices={[
            { value: dates.today, label: words.today },
            { value: dates.tomorrow, label: words.tomorrow },
            { value: dates.week, label: words.week },
          ]}
          ownLabel={words.ownDate}
          min={today}
          value={plan.when}
          onChange={(when) => edit({ plan: { ...plan, when } })}
        />
      </Question>
    </View>
  );
}

export function PlanFooter({ draft, move }: StepProps) {
  const today = useToday();
  return (
    <>
      <Button
        label={words.next}
        disabled={!canContinueSort(draft, today)}
        onPress={() => move(sortNext)}
      />
      <Button kind="quiet" label={words.skip} onPress={() => move(sortSkip)} />
    </>
  );
}

const styles = StyleSheet.create({ step: { gap: space.xl } });
