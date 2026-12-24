import { notebookWords } from "@clearing/content/notebook";
import { beliefLabels, lineToKeep, REFRAME_CARDS, reframeWords } from "@clearing/content/reframes";
import { BELIEFS, ownReframes, reframesThatHelped } from "@clearing/core";
import type { ReframeCard } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Field,
  LeftHere,
  Line,
  Lines,
  List,
  Screen,
  Section,
  Sections,
  Sheet,
  Written,
} from "@/components";
import { Spot } from "@/components/art";
import { useData, useDraft } from "@/data";
import { space, useDrawing } from "@/theme";
import { wordsToKeep } from "./keep";
import { beliefArt } from "./thought-page";
import { cardById, reasonFor } from "./thoughts";
import type { Moment } from "./thoughts";

/**
 * The whole library as an index: theirs, what helped before, then a part for each reason. A thing at
 * home and a thing in a store each have a list of their own.
 */
export function AllThoughts({
  moment,
  onPick,
  onBack,
}: {
  moment: Moment;
  onPick: (card: ReframeCard) => void;
  onBack: () => void;
}) {
  const data = useData();
  const [writing, setWriting] = useState(false);
  const { card: drawing } = useDrawing();
  const own = ownReframes(data).filter((w) => !w.notAgain);
  const fits = (card: ReframeCard) => card.moment === "any" || card.moment === moment;
  const helped = reframesThatHelped(data).flatMap(({ id }) => cardById(id) ?? []);
  const parts = [...BELIEFS, null].map((reason) => ({
    reason,
    cards: REFRAME_CARDS.filter((card) => fits(card) && reasonFor(card) === reason),
  }));
  return (
    <Screen title={reframeWords.allTitle} back={onBack} sheet>
      <Sections>
        <Section title={reframeWords.ownTitle}>
          {own.length ? (
            <List style={styles.own}>
              {own.map(({ id, text }) => (
                <Written key={id}>{`“${lineToKeep(text)}”`}</Written>
              ))}
            </List>
          ) : null}
          <Button
            kind="secondary"
            icon="edit-2"
            label={reframeWords.ownAdd}
            onPress={() => setWriting(true)}
            style={styles.add}
          />
        </Section>
        {helped.some(fits) ? (
          <Section title={reframeWords.helpedTitle}>
            <Titles cards={helped.filter(fits)} onPick={onPick} />
          </Section>
        ) : null}
        {parts.map(({ reason, cards }) =>
          cards.length ? (
            <View key={reason ?? "any"} style={styles.part}>
              {reason ? <Spot name={beliefArt[reason]} size={drawing} trim /> : null}
              <Section title={reason ? beliefLabels[reason].label : reframeWords.anyTitle}>
                <Titles cards={cards} onPick={onPick} />
              </Section>
            </View>
          ) : null,
        )}
      </Sections>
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
  return (
    <Lines>
      {cards.map((card) => (
        <Line key={card.id} quiet title={card.title} onPress={() => onPick(card)} />
      ))}
    </Lines>
  );
}

function WriteOwn({ open, onClose }: { open: boolean; onClose: () => void }) {
  const words = notebookWords.reframe;
  const [text, setText, draft] = useDraft("reframes:own", "");
  const save = () => {
    void draft.save(wordsToKeep(text, null));
    setText("");
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={reframeWords.ownAdd}
      buttons={
        <Button label={reframeWords.save} onPress={save} needs={!text.trim() && words.missing} />
      }
    >
      <LeftHere draft={draft} />
      <Field
        label={words.textLabel}
        placeholder={words.textPlaceholder}
        value={text}
        onChangeText={setText}
        maxLength={300}
        multiline
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  own: { gap: space.m },
  part: { gap: space.m },
  add: { alignSelf: "flex-start" },
});
