import { onramp } from "@clearing/content/onramp";
import { lessWords } from "@clearing/content/patterns";
import { roomWords } from "@clearing/content/rooms";
import { today as words } from "@clearing/content/today";
import {
  answerRoadmapSuggestion,
  applyLess,
  declineLess,
  needItLess,
  patchMain,
  profileOf,
  reminderToOffer,
  roomToAskAbout,
  settingsOf,
  suggestRoadmapChange,
  withAskedOn,
} from "@clearing/core";
import type { Change, Data, DateKey } from "@clearing/core";
import { useFocusEffect, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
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
  /** Said after a yes. A question that opens a page has nothing to say here. */
  done?: string;
  answer: (yes: boolean) => Change[];
  /** The page a yes opens. */
  opens?: Href;
  /** A yes that changed the roadmap, with a way to look at it. */
  roadmap?: boolean;
}

/**
 * One question a day at most: the evening reminder once, then a change to the roadmap. A room comes
 * last, and not once the day is done.
 */
function questionFor(data: Data, today: DateKey, dayDone: boolean): Question | null {
  if (settingsOf(data).askedOn === today) return null;
  // A browser can't send one.
  if (Platform.OS !== "web" && reminderToOffer(data))
    return {
      ...words.reminder,
      answer: () => [patchMain(store.getData(), "settings", { reminderOffered: today }, now())],
      opens: "/settings/reminders",
    };
  const change = suggestRoadmapChange(data, today);
  if (change) {
    const { detail, ...rest } = words.suggestion(
      change.reason,
      onramp.roadmap.habits[change.habit].title,
    );
    const answer = (yes: boolean) => answerRoadmapSuggestion(store.getData(), change, yes, now());
    return { ...rest, body: detail, answer, roadmap: true };
  }
  if (profileOf(data).roadmapAskedOn === today) return null;
  const less = needItLess(data, today);
  if (less) {
    const answer = (yes: boolean) => (yes ? applyLess : declineLess)(store.getData(), less, now());
    const roadmap = less.kind === "nextHabit" && less.next !== null;
    return { label: lessWords.label, ...lessWords.offer(less), answer, roadmap };
  }
  const room = dayDone ? null : roomToAskAbout(data, today);
  return (
    room && {
      ...words.room,
      title: roomWords.rate.ask(room.name),
      yes: roomWords.room.rate,
      answer: () => [],
      opens: `/room/${room.id}?rate=today`,
    }
  );
}

/**
 * The one gentle question now and then: change the roadmap, need Clearing a little less, or say how
 * a room is working.
 */
export function Offer({ today, dayDone }: { today: DateKey; dayDone: boolean }) {
  const data = useData();
  const router = useRouter();
  const { color } = useTheme();
  // Once one has been answered there isn't another the same day. What was said goes as they leave.
  const [answered, setAnswered] = useState<{ said: string | null; roadmap?: boolean } | null>(null);
  useFocusEffect(useCallback(() => () => setAnswered((was) => was && { said: null }), []));
  if (answered)
    return answered.said ? (
      <View style={styles.said}>
        <T tone="inkSoft" accessibilityLiveRegion="polite">
          {answered.said}
        </T>
        {answered.roadmap && (
          <Button
            label={words.seeRoadmap}
            kind="secondary"
            onPress={() => router.push("/roadmap")}
          />
        )}
      </View>
    ) : null;

  const question = questionFor(data, today, dayDone);
  if (!question) return null;
  const say = (yes: boolean) => {
    void commit(withAskedOn(store.getData(), question.answer(yes), now()));
    setAnswered({ said: (yes && question.done) || null, roadmap: question.roadmap });
    if (yes && question.opens) router.push(question.opens);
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
  said: { gap: space.m },
});
