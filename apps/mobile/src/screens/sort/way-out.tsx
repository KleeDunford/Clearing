import { backByDay, planDates } from "@clearing/core";
import type { DateKey, SortPlan } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { sortWords, wayLabels } from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, ChoiceList, DayPicker, Group, T } from "@/components";
import { Enter } from "@/components/motion";
import { useToday } from "@/data";
import { DateChoice } from "@/screens/maybe/date-choice";
import { gap } from "@/theme";

const words = sortWords.plan;

/**
 * When something leaves the home, and how: a let-go pile, a part of it, or a Maybe box they let go.
 * The day is filled in, so it comes first, where nobody saves it without having seen it.
 */
export function WayOutFields({
  plan,
  onChange,
}: {
  plan: SortPlan;
  onChange: (plan: SortPlan) => void;
}) {
  const today = useToday();
  const dates = planDates(today);
  return (
    <>
      <Group label={words.whenLabel}>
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
          onChange={(when) => onChange({ ...plan, when })}
        />
      </Group>
      <Group label={words.wayLabel}>
        <ChoiceList
          label={words.wayLabel}
          options={toOptions(wayLabels)}
          value={plan.way}
          onChange={(way) => onChange({ ...plan, way })}
        />
        {plan.way === "return" ? (
          <Enter>
            <BackBy
              day={plan.backBy ?? null}
              min={today}
              onChange={(day) => onChange(backByDay(plan, day))}
            />
          </Enter>
        ) : null}
      </Group>
    </>
  );
}

/** The last day it can go back to the store, for whoever knows it. */
function BackBy({
  day,
  min,
  onChange,
}: {
  day: DateKey | null;
  min: DateKey;
  onChange: (day: DateKey | null) => void;
}) {
  const { backBy } = words;
  const [open, setOpen] = useState(day !== null);
  if (!open)
    return (
      <Button
        kind="quiet"
        icon="plus"
        label={backBy.add}
        onPress={() => setOpen(true)}
        style={styles.quiet}
      />
    );
  return (
    <View style={styles.backBy}>
      <T as="strong">{backBy.title}</T>
      <DayPicker label={backBy.title} min={min} value={day} onChange={onChange} />
      {day ? <T>{`${backBy.set(day)} ${backBy.note}`}</T> : null}
      <Button
        kind="quiet"
        label={backBy.remove}
        onPress={() => {
          onChange(null);
          setOpen(false);
        }}
        style={styles.quiet}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  quiet: { alignSelf: "flex-start", paddingHorizontal: 0 },
  backBy: { gap: gap.under },
});
