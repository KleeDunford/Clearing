import { reflect } from "@clearing/content/reflect";
import { lineFor, pastThought } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Field, More, T } from "@/components";
import { useData } from "@/data";
import { font, space } from "@/theme";
import { Quote } from "../quote";
import type { LookBack } from "../use-look-back";
import { dateName } from "../when";

const words = reflect.thought;

/** One kinder thought: tonight's question, room to answer, and something to read. All optional. */
export function ThoughtStep({ draft, edit }: LookBack) {
  const past = pastThought(useData(), draft.id);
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
            {words.past(dateName(past.on, draft.id))}
          </T>
          <Quote numberOfLines={6}>{past.text}</Quote>
        </View>
      )}
      <More label={words.read}>
        <T as="heading" accessibilityRole="none">
          {lineFor(words.readings, draft.id)}
        </T>
      </More>
    </>
  );
}

const styles = StyleSheet.create({
  italic: { fontFamily: font.serifItalic },
  past: { gap: space.xs, marginTop: space.s },
});
