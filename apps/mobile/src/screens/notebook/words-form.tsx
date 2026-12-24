import { addOwnWords, deleteOwnWords, makeId, showAgain } from "@clearing/core";
import type { Id, OwnWords } from "@clearing/core";
import { notebookWords } from "@clearing/content/notebook";
import { toOptions } from "@clearing/content/pause";
import { ruleIdeas } from "@clearing/content/patterns";
import { beliefLabels } from "@clearing/content/reframes";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chips, Field, Group, Icon, say, Tap, T } from "@/components";
import { commit, store, useData, useDraft } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { FormPage } from "./form-page";
import { TakeOut } from "./take-out";
import { useLeave } from "./use-leave";

/** A thought in their own words, or a rule they make for themselves. */
export function WordsForm({
  id,
  kind,
  about,
}: {
  id: Id;
  kind: OwnWords["kind"];
  /** What a new rule is about, when Patterns sent them here. */
  about?: string;
}) {
  const leave = useLeave(kind);
  const [before] = useState(() => store.getData().ownWords[id]);
  const [value, setValue, draft] = useDraft<Pick<OwnWords, "text" | "belief">>(
    `notebook:${kind}:${before ? id : "new"}`,
    { text: before?.text ?? "", belief: before?.belief ?? null },
  );
  const { text, belief } = value;
  const setText = (next: string) => setValue({ ...value, text: next });
  const words = notebookWords[kind];

  const save = () => {
    const input = { id: before?.id ?? makeId(now(), randomUUID()), kind, text, belief, about };
    void draft.save(addOwnWords(store.getData(), input, now()));
    say(notebookWords.saved);
    leave();
  };

  return (
    <FormPage
      title={before ? notebookWords.edit : words.add}
      help={before ? undefined : words.help}
      saveLabel={notebookWords.save}
      missing={text.trim() ? null : words.missing}
      draft={draft}
      onSave={save}
      onLeave={leave}
    >
      <Field
        multiline
        label={words.textLabel}
        placeholder={words.textPlaceholder}
        value={text}
        onChangeText={setText}
      />
      {kind === "reframe" ? (
        <Group label={notebookWords.reframe.beliefLabel}>
          <Chips
            single
            label={notebookWords.reframe.beliefLabel}
            options={toOptions(beliefLabels)}
            value={belief ? [belief] : []}
            onChange={([picked = null]) => setValue({ ...value, belief: picked })}
          />
        </Group>
      ) : null}
      {before ? <PutAside id={id} /> : null}
      {kind === "rule" && !before ? <Ideas text={text} about={about} onPick={setText} /> : null}
      {before ? (
        <TakeOut
          onTakeOut={() => {
            void draft.save(deleteOwnWords(store.getData(), id));
            leave();
          }}
        />
      ) : null}
    </FormPage>
  );
}

/** They asked not to see it again, somewhere else. It is taken back here. */
function PutAside({ id }: { id: Id }) {
  const words: OwnWords | undefined = useData().ownWords[id];
  if (!words?.notAgain) return null;
  const { putAside, showAgain: label } = notebookWords.reframe;
  const show = () =>
    void commit(showAgain(store.getData(), { from: { collection: "ownWords", id } }, now()));
  return (
    <View>
      <T>{putAside}</T>
      <Button kind="quiet" label={label} onPress={show} style={styles.link} />
    </View>
  );
}

/**
 * The ones they haven't made theirs yet. Tapping one writes it in the box, to keep or to change.
 * They go away once the box holds words of their own, so that a stray tap can't write over them.
 */
function Ideas({
  text,
  about,
  onPick,
}: {
  text: string;
  about?: string;
  onPick: (text: string) => void;
}) {
  const { color } = useTheme();
  const { ideas, ideasLabel } = notebookWords.rule;
  const [left] = useState(() => {
    const made = Object.values(store.getData().ownWords).map((rule) => rule.text);
    return [...new Set([...ruleIdeas(about), ...ideas])].filter((idea) => !made.includes(idea));
  });
  if (!left.length || (text.trim() && !left.includes(text))) return null;
  return (
    <View>
      <T as="label">{ideasLabel}</T>
      {left.map((idea) => (
        <Tap
          key={idea}
          onPress={() => onPick(idea)}
          accessibilityState={{ selected: idea === text }}
          aria-pressed={idea === text}
          style={[styles.idea, { borderBottomColor: color.line }]}
        >
          <T style={styles.ideaText}>{idea}</T>
          <Icon name={idea === text ? "check" : "plus"} size={20} color={color.brand} />
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  idea: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderBottomWidth: 1,
    paddingVertical: space.m,
  },
  ideaText: { flex: 1 },
  link: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
