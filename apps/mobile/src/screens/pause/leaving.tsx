import { waitingWords as words } from "@clearing/content/pause";
import { leavingName, leavingWords } from "@clearing/content/sort";
import { leavingPlanOf } from "@clearing/core";
import type { DateKey, Leaving } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, LinkRow, T, useReveal, useSay } from "@/components";
import { Enter } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { LeavingAnswers, type LeavingSaid } from "@/screens/sort/leaving-answers";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";

/**
 * One thing that is to leave the house, with its day and its way. It opens on whether it is gone,
 * and it can be given another day or another way, or stay after all. `leaving` is what it was when
 * the page opened. Its last day to go back can be put right without closing it.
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
  const [answer, setAnswer] = useState<LeavingSaid | null>(null);
  const node = useReveal(open);
  useSay(answer?.said ?? null);
  const it = { ...leaving, plan: leavingPlanOf(useData(), leaving) ?? leaving.plan };
  const { many } = leavingName(it);
  const title = leavingWords.listed(it);
  const late = leavingWords.late(it.plan, today, many);
  return (
    <View ref={node} style={[styles.thing, { borderBottomColor: color.line }]}>
      {answer ? (
        <LinkRow first title={title} />
      ) : (
        <LinkRow
          first
          title={title}
          detail={leavingWords.line(it.plan, today, many)}
          right={open ? "chevron-up" : "chevron-down"}
          expanded={open}
          onPress={onToggle}
        />
      )}
      {answer ? (
        <Enter style={styles.answers}>
          <T>{answer.said}</T>
          <Button
            kind="quiet"
            label={words.undo}
            onPress={() => {
              void commit(answer.undo(store.getData(), now()));
              setAnswer(null);
            }}
            style={styles.undo}
          />
        </Enter>
      ) : open ? (
        <View style={styles.answers}>
          <View>
            <T as="strong">{leavingWords.ask(it, today).title}</T>
            {late ? <T>{late}</T> : null}
          </View>
          <LeavingAnswers
            it={it}
            onAnswer={(given) => {
              void commit(given.rule(store.getData(), now()));
              setAnswer(given);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  thing: { borderBottomWidth: 1 },
  answers: { gap: space.m, paddingBottom: space.l },
  undo: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
