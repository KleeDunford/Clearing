import { reframeWords } from "@clearing/content/reframes";
import { addOwnWords, makeId, ownReframes } from "@clearing/core";
import type { Belief } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Field, Notice, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { Heading } from "./heading";
import type { Thought } from "./thoughts";

const keptAlready = (text: string) =>
  ownReframes(store.getData()).some((w) => w.text === text.trim());

/** Saves a thought to the notebook, once: the same words twice would be read twice. */
export function keepWords(text: string, belief: Belief | null) {
  if (keptAlready(text)) return;
  const at = now();
  const id = makeId(at, randomUUID());
  void commit(addOwnWords(store.getData(), { id, kind: "reframe", text, belief }, at));
}

/** After "This one helps". They choose what happens to the thing, and can keep the thought. */
export function Helped({
  thought,
  belief,
  onDone,
}: {
  thought: Thought;
  belief: Belief;
  onDone: () => void;
}) {
  const words = reframeWords.helped;
  const line = thought.kind === "card" ? thought.card.title : thought.text;
  const [own, setOwn] = useState("");
  /** What went into the notebook. */
  const [kept, setKept] = useState(() =>
    thought.kind === "card" && keptAlready(line) ? line : null,
  );
  // On a short screen the drawing would push the words out of sight.
  const roomy = useWindowDimensions().height >= 760;
  // Their own words are in the notebook already, and a fact about them is always at hand.
  const canKeep = thought.kind === "card" && kept === null;
  const keep = (text: string) => {
    keepWords(text, belief);
    setKept(text.trim());
  };
  const done = () => {
    // Words they went to the trouble of writing are kept, whichever button they press.
    if (canKeep && own.trim()) keepWords(own, belief);
    onDone();
  };
  return (
    <>
      <Heading title={words.title} lede={words.body} />
      {roomy ? (
        <View style={styles.art}>
          <Spot name="notebook" size={130} />
        </View>
      ) : null}
      {kept !== null ? (
        <Notice kind="good" title={reframeWords.saved}>
          <T>{`“${kept}”`}</T>
        </Notice>
      ) : (
        <T as="heading" accessibilityRole={undefined}>
          {thought.kind === "evidence" ? line : `“${line}”`}
        </T>
      )}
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
      <View style={styles.buttons}>
        {canKeep ? (
          <Button label={reframeWords.save} onPress={() => keep(own.trim() || line)} />
        ) : null}
        <Button kind={canKeep ? "secondary" : "primary"} label={words.done} onPress={done} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: "center", paddingVertical: space.s },
  buttons: { gap: space.s, marginTop: "auto", paddingTop: space.l },
});
