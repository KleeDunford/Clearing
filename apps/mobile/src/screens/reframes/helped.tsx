import { reframeWords } from "@clearing/content/reframes";
import type { Belief } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Screen, T, Taped, useSay, Written } from "@/components";
import { useDraft } from "@/data";
import { space } from "@/theme";
import { keptAlready, wordsToKeep } from "./keep";
import type { Thought } from "./thoughts";

/** After "This one helps". They choose what happens to the thing, and can keep the thought. */
export function Helped({
  thought,
  belief,
  onBack,
  onDone,
}: {
  thought: Thought;
  belief: Belief | null;
  onBack: () => void;
  onDone: () => void;
}) {
  const words = reframeWords.helped;
  const line = thought.kind === "card" ? thought.card.title : thought.text;
  const [own, setOwn, draft] = useDraft(`reframes:own:${thought.id}`, "");
  /** What went into the notebook. */
  const [kept, setKept] = useState(() =>
    thought.kind === "card" && keptAlready(line) ? line : null,
  );
  useSay(kept === null ? null : reframeWords.saved);
  // Their own words are in the notebook already, and a fact about them is always at hand.
  const canKeep = thought.kind === "card" && kept === null;
  const keep = (text: string) => {
    void draft.save(wordsToKeep(text, belief));
    setKept(text.trim());
  };
  const done = () => {
    // Words they went to the trouble of writing are kept, whichever button they press.
    if (canKeep && own.trim()) void draft.save(wordsToKeep(own, belief));
    onDone();
  };
  return (
    <Screen
      title={words.title}
      lede={words.body}
      back={onBack}
      sheet
      footer={
        <>
          {canKeep ? (
            <Button label={reframeWords.save} onPress={() => keep(own.trim() || line)} />
          ) : null}
          <Button kind={canKeep ? "quiet" : "primary"} label={words.done} onPress={done} />
        </>
      }
    >
      <View style={styles.page}>
        <Taped style={styles.note}>
          {thought.kind === "evidence" ? (
            <T as="strong">{line}</T>
          ) : (
            <Written>{`“${kept ?? line}”`}</Written>
          )}
        </Taped>
        {kept !== null ? <T tone="brand">{reframeWords.saved}</T> : null}
        {canKeep ? (
          <Field
            label={words.ownLabel}
            help={words.ownHelp}
            value={own}
            onChangeText={setOwn}
            maxLength={300}
            multiline
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xl },
  note: { padding: space.l },
});
