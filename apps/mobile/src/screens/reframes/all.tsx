import { notebookWords } from "@clearing/content/notebook";
import { beliefLabels, REFRAME_CARDS, reframeWords } from "@clearing/content/reframes";
import { ownReframes, reframesThatHelped } from "@clearing/core";
import type { Belief, ReframeCard } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Icon, Screen, Sheet, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";
import { keepWords } from "./helped";
import { beliefArt } from "./thought-page";
import { cardById } from "./thoughts";

/** The whole library as an index: theirs, what helped before, then a part for each reason. */
export function AllThoughts({
  onBack,
  onPick,
}: {
  onBack: () => void;
  onPick: (card: ReframeCard) => void;
}) {
  const data = useData();
  const [writing, setWriting] = useState(false);
  const own = ownReframes(data);
  const helped = reframesThatHelped(data).flatMap(({ id }) => cardById(id) ?? []);
  return (
    <Screen title={reframeWords.allTitle} back={onBack}>
      <View style={styles.part}>
        <T as="heading">{reframeWords.ownTitle}</T>
        {own.map(({ id, text }) => (
          <T key={id}>{`“${text}”`}</T>
        ))}
        <Button
          kind="secondary"
          icon="edit-2"
          label={reframeWords.ownAdd}
          onPress={() => setWriting(true)}
          style={styles.add}
        />
      </View>
      {helped.length ? (
        <View style={styles.part}>
          <T as="heading">{reframeWords.helpedTitle}</T>
          <Titles cards={helped} onPick={onPick} />
        </View>
      ) : null}
      {(Object.keys(beliefLabels) as Belief[]).map((belief) => (
        <View key={belief} style={styles.part}>
          <View style={styles.head}>
            <Spot name={beliefArt[belief]} size={56} />
            <T as="heading" style={styles.headWords}>
              {beliefLabels[belief].label}
            </T>
          </View>
          <Titles
            cards={REFRAME_CARDS.filter((card) => card.beliefs[0] === belief)}
            onPick={onPick}
          />
        </View>
      ))}
      <WriteOwn open={writing} onClose={() => setWriting(false)} />
    </Screen>
  );
}

function Titles({
  cards,
  onPick,
}: {
  cards: readonly ReframeCard[];
  onPick: (card: ReframeCard) => void;
}) {
  const { color } = useTheme();
  return (
    <View>
      {cards.map((card, i) => (
        <Tap
          key={card.id}
          onPress={() => onPick(card)}
          accessibilityLabel={card.title}
          style={[styles.title, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
        >
          <T style={styles.words}>{card.title}</T>
          <Icon name="chevron-right" size={20} color={color.inkQuiet} />
        </Tap>
      ))}
    </View>
  );
}

function WriteOwn({ open, onClose }: { open: boolean; onClose: () => void }) {
  const words = notebookWords.reframe;
  const [text, setText] = useState("");
  const [missing, setMissing] = useState(false);
  const save = () => {
    if (!text.trim()) return setMissing(true);
    keepWords(text, null);
    setText("");
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={reframeWords.ownAdd}>
      <Field
        label={words.textLabel}
        placeholder={words.textPlaceholder}
        error={missing ? words.missing : undefined}
        value={text}
        onChangeText={(value) => {
          setMissing(false);
          setText(value);
        }}
        maxLength={300}
        multiline
      />
      <Button label={reframeWords.save} onPress={save} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  part: { gap: space.m, marginTop: space.l },
  head: { flexDirection: "row", alignItems: "center", gap: space.m },
  headWords: { flex: 1 },
  title: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m },
  words: { flex: 1 },
  add: { alignSelf: "flex-start" },
});
