import { onramp } from "@clearing/content/onramp";
import { lessWords } from "@clearing/content/patterns";
import { today as words } from "@clearing/content/today";
import {
  answerRoadmapSuggestion,
  applyLess,
  declineLess,
  needItLess,
  profileOf,
  suggestRoadmapChange,
} from "@clearing/core";
import type { Change, Data, DateKey } from "@clearing/core";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";

interface Question {
  label?: string;
  title: string;
  body: string;
  yes: string;
  no: string;
  done: string;
  answer: (yes: boolean) => Change[];
}

/** One question a day at most. A change to the roadmap comes first: it can be about safety. */
function questionFor(data: Data, today: DateKey): Question | null {
  const change = suggestRoadmapChange(data, today);
  if (change) {
    const { detail, ...rest } = words.suggestion(
      change.reason,
      onramp.roadmap.habits[change.habit].title,
    );
    const answer = (yes: boolean) => answerRoadmapSuggestion(store.getData(), change, yes, now());
    return { ...rest, body: detail, answer };
  }
  if (profileOf(data).roadmapAskedOn === today) return null;
  const less = needItLess(data, today);
  if (!less) return null;
  const answer = (yes: boolean) => (yes ? applyLess : declineLess)(store.getData(), less, now());
  return { label: lessWords.label, ...lessWords.offer(less), answer };
}

/** The one gentle question now and then: change the roadmap, or need Clearing a little less. */
export function Offer({ today }: { today: DateKey }) {
  const data = useData();
  const { color } = useTheme();
  // Once one has been answered there isn't another the same day. What was said goes as they leave.
  const [answered, setAnswered] = useState<{ said: string | null } | null>(null);
  useFocusEffect(useCallback(() => () => setAnswered((was) => was && { said: null }), []));
  if (answered)
    return answered.said ? (
      <T tone="inkSoft" accessibilityLiveRegion="polite">
        {answered.said}
      </T>
    ) : null;

  const question = questionFor(data, today);
  if (!question) return null;
  const say = (yes: boolean) => {
    void commit(question.answer(yes));
    setAnswered({ said: yes ? question.done : null });
  };
  return (
    <View style={[styles.offer, { borderTopColor: color.line }]}>
      <View style={styles.words}>
        {question.label ? (
          <T as="label" tone="gold">
            {question.label}
          </T>
        ) : null}
        <T as="heading">{question.title}</T>
        <T tone="inkSoft">{question.body}</T>
      </View>
      <View style={styles.answers}>
        <Button label={question.yes} kind="secondary" onPress={() => say(true)} />
        <Button label={question.no} kind="quiet" onPress={() => say(false)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { borderTopWidth: 1, paddingTop: space.xl, gap: space.l },
  words: { gap: space.xs },
  answers: { gap: space.xs },
});
