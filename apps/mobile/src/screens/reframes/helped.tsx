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

/** Saves a thought to the notebook, once: the same words twice would be read twice. */
export function keepWords(text: string, belief: Belief | null) {
  const data = store.getData();
  if (ownReframes(data).some((w) => w.text === text.trim())) return;
  const at = now();
  const id = makeId(at, randomUUID());
  void commit(addOwnWords(data, { id, kind: "reframe", text, belief }, at));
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
  const title = thought.kind === "card" ? thought.card.title : "";
  const [text, setText] = useState(title);
  const [saved, setSaved] = useState(() =>
    ownReframes(store.getData()).some((w) => w.text === title),
  );
  // On a short screen the drawing would push the words out of sight.
  const roomy = useWindowDimensions().height >= 760;
  const canKeep = thought.kind === "card" && !saved;
  const keep = () => {
    keepWords(text, belief);
    setSaved(true);
  };
  const done = () => {
    // Words they went to the trouble of changing are kept, whichever button they press.
    if (canKeep && text.trim() !== title) keepWords(text, belief);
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
      {canKeep ? (
        <Field
          label={words.ownLabel}
          help={words.ownHelp}
          value={text}
          onChangeText={setText}
          maxLength={300}
          multiline
        />
      ) : thought.kind === "card" ? (
        <Notice kind="good" title={reframeWords.saved}>
          <T>{`“${text.trim()}”`}</T>
        </Notice>
      ) : null}
      <View style={styles.buttons}>
        {canKeep ? (
          <Button label={reframeWords.save} onPress={keep} disabled={!text.trim()} />
        ) : null}
        <Button kind={canKeep ? "secondary" : "primary"} label={words.done} onPress={done} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: "center", paddingVertical: space.m },
  buttons: { gap: space.s, marginTop: "auto", paddingTop: space.l },
});
