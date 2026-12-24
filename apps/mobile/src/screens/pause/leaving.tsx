import { maybeWords } from "@clearing/content/maybe";
import { pauseWords, waitingWords as words } from "@clearing/content/pause";
import { leavesHow, pileWords, sortWords } from "@clearing/content/sort";
import { today as todayWords } from "@clearing/content/today";
import { answerLeaving, leavingPlanOf, moveLeaving, planDates, undoLeaving } from "@clearing/core";
import type { DateKey, Leaving } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, LinkRow, Sheet, T, useReveal, useSay } from "@/components";
import { Enter } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { DateChoice } from "@/screens/maybe/date-choice";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";

const { letGo } = todayWords;
const { whenLabel, tomorrow, week, ownDate } = sortWords.plan;

const nameOf = ({ from, what, name }: Leaving) =>
  from === "maybeBox"
    ? name || maybeWords.noName
    : what || (name ? pileWords.some(name) : words.leaving.noName);

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * One thing that is to leave the house, with its day and its way. It opens on whether it is gone,
 * and it can be given another day, or stay after all. `leaving` is what it was when the page opened.
 */
export function LeavingRow({
  leaving,
  today,
  open,
  onToggle,
}: {
  leaving: Leaving;
  today: DateKey;
  open: boolean;
  onToggle: () => void;
}) {
  const { color } = useTheme();
  const plan = leavingPlanOf(useData(), leaving);
  const [picking, setPicking] = useState(false);
  const dates = planDates(today);
  const [day, setDay] = useState<DateKey>(dates.tomorrow);
  const node = useReveal(open);
  const { plan: before } = leaving;
  const said = !plan
    ? letGo.said.kept
    : plan.done
      ? letGo.said.left
      : plan.when !== before.when
        ? words.leaving.longer(plan.when, today)
        : null;
  useSay(said);
  const answer = (it: "left" | "kept") =>
    void commit(answerLeaving(store.getData(), leaving, it, now()));
  const title = nameOf(leaving);
  return (
    <View ref={node} style={[styles.thing, { borderBottomColor: color.line }]}>
      {said ? (
        <LinkRow first title={title} />
      ) : (
        <LinkRow
          first
          title={title}
          detail={capital(leavesHow(before, today))}
          right={open ? "chevron-up" : "chevron-down"}
          expanded={open}
          onPress={onToggle}
        />
      )}
      {said ? (
        <Enter style={styles.answers}>
          <T>{said}</T>
          <Button
            kind="quiet"
            label={words.undo}
            onPress={() => void commit(undoLeaving(store.getData(), leaving, before, now()))}
            style={styles.undo}
          />
        </Enter>
      ) : open ? (
        <View style={styles.answers}>
          <T as="strong">{words.leaving.ask}</T>
          <Button kind="secondary" label={letGo.left} onPress={() => answer("left")} />
          <Button kind="secondary" label={letGo.kept} onPress={() => answer("kept")} />
          <Button kind="quiet" label={words.longer} onPress={() => setPicking(true)} />
        </View>
      ) : null}
      <Sheet
        open={picking}
        onClose={() => setPicking(false)}
        title={words.longer}
        buttons={
          <Button
            label={pauseWords.choice.save}
            onPress={() => {
              void commit(moveLeaving(store.getData(), leaving, day, now()));
              setPicking(false);
            }}
          />
        }
      >
        <DateChoice
          label={whenLabel}
          choices={[
            { value: dates.tomorrow, label: tomorrow },
            { value: dates.week, label: week },
          ]}
          ownLabel={ownDate}
          min={today}
          value={day}
          onChange={setDay}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  thing: { borderBottomWidth: 1 },
  answers: { gap: space.m, paddingBottom: space.l },
  undo: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
