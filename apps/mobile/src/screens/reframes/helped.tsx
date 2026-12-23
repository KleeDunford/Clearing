import { reframeWords } from "@clearing/content/reframes";
import { addOwnWords, makeId, ownReframes } from "@clearing/core";
import type { Belief } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Notice, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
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
  onBack,
  onDone,
}: {
  thought: Thought;
  belief: Belief;
  onBack: () => void;
  onDone: () => void;
}) {
  const words = reframeWords.helped;
  const title = thought.kind === "card" ? thought.card.title : "";
  const [text, setText] = useState(title);
  const [saved, setSaved] = useState(() =>
    ownReframes(store.getData()).some((w) => w.text === title),
  );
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
    <Screen
      back={onBack}
      title={words.title}
      lede={words.body}
      footer={
        <>
          {canKeep ? (
            <Button label={reframeWords.save} onPress={keep} disabled={!text.trim()} />
          ) : null}
          <Button kind={canKeep ? "secondary" : "primary"} label={words.done} onPress={done} />
        </>
      }
    >
      <View style={styles.art}>
        <Spot name="notebook" size={130} />
      </View>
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
    </Screen>
  );
}

const styles = StyleSheet.create({ art: { alignItems: "center", paddingVertical: space.m } });
