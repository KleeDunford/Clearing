import { waitingWords as words } from "@clearing/content/pause";
import { leavingName, leavingWords } from "@clearing/content/sort";
import type { DateKey, Leaving } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, LinkRow, T, useReveal, useSay } from "@/components";
import { Enter } from "@/components/motion";
import { commit, store } from "@/data";
import { LeavingAnswers, type LeavingSaid } from "@/screens/sort/leaving-answers";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";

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
  const [answer, setAnswer] = useState<LeavingSaid | null>(null);
  const node = useReveal(open);
  useSay(answer?.said ?? null);
  const title = leavingWords.listed(leaving);
  return (
    <View ref={node} style={[styles.thing, { borderBottomColor: color.line }]}>
      {answer ? (
        <LinkRow first title={title} />
      ) : (
        <LinkRow
          first
          title={title}
          detail={leavingWords.line(leaving.plan, today, leavingName(leaving).many)}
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
          <T as="strong">{leavingWords.ask(leaving).title}</T>
          <LeavingAnswers
            it={leaving}
            onAnswer={(it) => {
              void commit(it.rule(store.getData(), now()));
              setAnswer(it);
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
