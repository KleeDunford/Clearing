import { backup } from "@clearing/content/settings";
import { importChanges, profileOf } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Heading, Notice, Section, T, Tick, useSay } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData, useStoreState } from "@/data";
import { NotDurable } from "@/screens/today/not-durable";
import { pickBackupFile } from "@/services/backup-file";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { gap, space, useDrawing } from "@/theme";
import { calendarDay, HERE } from "../parts/save-file";
import { openBackup } from "./contents";
import type { Opened } from "./contents";

const { restore: words } = backup;

/** A backup that can be read and has something new in it. */
export type ChosenFile = Extract<Opened, { status: "ready" }>;

export function Choose({
  alone,
  onFile,
}: {
  /** The only thing on the page: its title is this one, and its button the main one. */
  alone: boolean;
  onFile: (file: ChosenFile) => void;
}) {
  const [note, setNote] = useState<{ kind: "note" | "problem"; text: string } | null>(null);
  // A notice about a problem says itself.
  useSay(note?.kind === "note" ? note.text : null);

  async function choose() {
    setNote(null);
    const picked = await pickBackupFile();
    if (picked.status === "cancelled") return;
    if (picked.status === "failed")
      return setNote({ kind: "problem", text: words.problems.cantOpen });
    const opened = openBackup(picked.text, store.getData(), now());
    if (opened.status === "ready") onFile(opened);
    else if (opened.status === "nothingNew") setNote({ kind: "note", text: words.nothingNew });
    else setNote({ kind: "problem", text: words.problems[opened.problem] });
  }

  const rest = (
    <>
      {/* Over the button, because under it is often below the edge of the screen. */}
      {note && <Notice kind={note.kind}>{note.text}</Notice>}
      <Button
        kind={alone ? "primary" : "secondary"}
        icon="folder"
        label={words.button}
        onPress={() => void choose()}
      />
    </>
  );
  return alone ? (
    <>
      <Heading title={words.heading} lede={words.body} />
      {rest}
    </>
  ) : (
    <Section title={words.heading} note={words.body}>
      {rest}
    </Section>
  );
}

/** What is in the file, and the question. */
export function BringIn({
  file,
  onDone,
  onCancel,
}: {
  file: ChosenFile;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  async function bringIn() {
    setBusy(true);
    await commit(importChanges(store.getData(), file.backup, now()));
    if (!store.getState().saveFailed) tap("done");
    onDone();
  }
  return (
    <>
      <Heading title={words.confirmTitle} lede={words.from(calendarDay(file.backup.exportedAt))} />
      <View style={styles.contents}>
        {words.holds(file.has).map((line) => (
          <View key={line} style={styles.line}>
            <Tick size={22} />
            <T style={styles.words}>{line}</T>
          </View>
        ))}
      </View>
      {file.into === "empty" ? null : <T>{words.into[file.into]}</T>}
      <View style={styles.buttons}>
        <Button label={words.confirmButton} busy={busy} onPress={() => void bringIn()} />
        <Button kind="quiet" label={words.cancel} disabled={busy} onPress={onCancel} />
      </View>
    </>
  );
}

export function BroughtIn({ file, welcome }: { file: ChosenFile; welcome: boolean }) {
  const router = useRouter();
  // The note over every screen has the button that tries again. This page changes when it works.
  const { saveFailed } = useStoreState();
  const { audience } = profileOf(useData());
  const canRemind = HERE === "phone" && audience === "me";
  const { spot } = useDrawing();
  return (
    <>
      <View style={saveFailed && styles.underNote}>
        <Spot name="notebook" size={spot} trim />
      </View>
      <T as="title">{saveFailed ? words.notSavedTitle : words.doneTitle}</T>
      <T>{saveFailed ? words.notSaved : file.dropped ? words.donePartly : words.done}</T>
      <NotDurable />
      {canRemind && file.into !== "lived" ? <T>{words.reminders}</T> : null}
      {/* The welcome sees that it is over and leads on to Today, so it isn't left behind it. */}
      <Button label={words.today} onPress={() => router.dismissTo(welcome ? "/welcome" : "/")} />
    </>
  );
}

const styles = StyleSheet.create({
  contents: { gap: space.s },
  line: { flexDirection: "row", alignItems: "flex-start", gap: space.s },
  words: { flex: 1 },
  buttons: { gap: gap.under },
  /** Room for the note, so that it covers the picture and not the words. */
  underNote: { paddingBottom: 180 },
});
