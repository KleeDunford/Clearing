import { today as words } from "@clearing/content/today";
import type { TodayAction } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { LinkRow } from "@/screens/tools/link-row";
import { space } from "@/theme";
import { LetGoAnswers } from "./let-go";
import type { AnswerLetGo } from "./let-go";
import { wordsFor } from "./words";

/** The quieter things, for someone who wants more than the one. */
export function MoreToDo({
  actions,
  onLetGo,
  said,
}: {
  actions: readonly TodayAction[];
  onLetGo: AnswerLetGo;
  /** What an answer given here says back. */
  said: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!actions.length && !said) return null;
  return (
    <View>
      <T as="label" tone="inkSoft" accessibilityRole="header">
        {words.moreTitle}
      </T>
      {said}
      {actions.map((action, i) => {
        const { title, detail } = wordsFor(action);
        return action.kind === "letGo" ? (
          <View key={action.sortId}>
            <LinkRow
              title={title}
              detail={detail}
              first={i === 0}
              right={open ? "chevron-up" : "chevron-down"}
              expanded={open}
              onPress={() => setOpen(!open)}
            />
            {open && (
              <View style={styles.answers}>
                <LetGoAnswers sortId={action.sortId} onAnswer={onLetGo} />
              </View>
            )}
          </View>
        ) : (
          <LinkRow
            key={action.kind}
            title={title}
            detail={detail}
            first={i === 0}
            onPress={() => action.route && router.push(action.route as Href)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  answers: { paddingBottom: space.l },
});
