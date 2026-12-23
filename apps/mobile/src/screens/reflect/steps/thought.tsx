import { REFRAME_CARDS } from "@clearing/content/reframes";
import { reflect } from "@clearing/content/reflect";
import { formatDate, isQuiet, lineFor, pastThought, rankReframes } from "@clearing/core";
import type { Data, ReflectionDraft } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Card, Field, More, T } from "@/components";
import { useData } from "@/data";
import { font, space } from "@/theme";
import { Quote } from "../quote";
import type { LookBack } from "../use-look-back";

const words = reflect.thought;

/** One kinder thought: tonight's question, room to answer, and something to read. All optional. */
export function ThoughtStep({ draft, edit }: LookBack) {
  const data = useData();
  const past = pastThought(data, draft.id);
  const card = cardFor(data, draft);
  return (
    <>
      <T as="heading" style={styles.italic}>
        {lineFor(words.prompts, draft.id)}
      </T>
      <Field
        label={words.label}
        placeholder={words.placeholder}
        value={draft.reframe}
        onChangeText={(reframe) => edit({ reframe })}
        multiline
      />
      {past && (
        <View style={styles.past}>
          <T as="small" tone="inkSoft">
            {words.past(formatDate(past.on, { month: "long", day: "numeric" }))}
          </T>
          <Quote numberOfLines={6}>{past.text}</Quote>
        </View>
      )}
      {card && (
        <More label={words.read}>
          <Card>
            <T as="heading">{card.title}</T>
            <T>{card.body}</T>
          </Card>
        </More>
      )}
    </>
  );
}

/** One of the few cards that fit this day best, and a different one each evening. */
function cardFor(data: Data, draft: ReflectionDraft) {
  const moment = draft.cameIn.length + draft.pauseIds.length ? "pause" : "sort";
  const cards = isQuiet(draft) ? REFRAME_CARDS.filter((c) => c.moment === "any") : REFRAME_CARDS;
  const wish = { moment, beliefs: draft.beliefs, route: draft.cameIn[0]?.route } as const;
  const [first, ...rest] = rankReframes(cards, data, wish).slice(0, 5);
  return first && lineFor([first, ...rest], draft.id);
}

const styles = StyleSheet.create({
  italic: { fontFamily: font.serifItalic },
  past: { gap: space.xs, marginTop: space.s },
});
