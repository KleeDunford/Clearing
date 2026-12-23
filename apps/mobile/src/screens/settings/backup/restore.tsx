import { backup } from "@clearing/content/settings";
import { importChanges } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Notice, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useStoreState } from "@/data";
import { NotDurable } from "@/screens/today/not-durable";
import { pickBackupFile } from "@/services/backup-file";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { space, useTheme } from "@/theme";
import { calendarDay } from "../parts/save-file";
import { Section } from "../parts/section";
import { openBackup } from "./contents";
import type { Opened } from "./contents";

const { restore: words } = backup;

/** A backup that can be read and has something new in it. */
export type ChosenFile = Extract<Opened, { status: "ready" }>;

export function Choose({
  first,
  onFile,
}: {
  /** The only thing to do here, so the button is the main one. */
  first: boolean;
  onFile: (file: ChosenFile) => void;
}) {
  const [note, setNote] = useState<{ kind: "note" | "problem"; text: string } | null>(null);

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

  return (
    <Section heading={words.heading}>
      <T>{words.body}</T>
      {/* Over the button, because under it is often below the edge of the screen. */}
      {note && (
        <View accessibilityLiveRegion="polite">
          <Notice kind={note.kind}>{note.text}</Notice>
        </View>
      )}
      <Button
        kind={first ? "primary" : "secondary"}
        icon="folder"
        label={words.button}
        onPress={() => void choose()}
      />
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
  const { color } = useTheme();
  const [busy, setBusy] = useState(false);
  async function bringIn() {
    setBusy(true);
    await commit(importChanges(store.getData(), file.backup, now()));
    if (!store.getState().saveFailed) tap("done");
    onDone();
  }
  return (
    <>
      <T as="title">{words.confirmTitle}</T>
      <View style={styles.contents}>
        <T>{words.from(calendarDay(file.backup.exportedAt))}</T>
        {words.holds(file.has).map((line) => (
          <View key={line} style={styles.line}>
            <Icon name="check" size={20} color={color.brand} />
            <T style={styles.words}>{line}</T>
          </View>
        ))}
      </View>
      {file.joins && <T>{words.joins}</T>}
      <Button label={words.confirmButton} busy={busy} onPress={() => void bringIn()} />
      <Button kind="secondary" label={words.cancel} disabled={busy} onPress={onCancel} />
    </>
  );
}

export function BroughtIn({ file, welcome }: { file: ChosenFile; welcome: boolean }) {
  const router = useRouter();
  // The note over every screen has the button that tries again. This page changes when it works.
  const { saveFailed } = useStoreState();
  return (
    <>
      <View style={[styles.picture, saveFailed && styles.underNote]}>
        <Spot name="notebook" size={160} />
      </View>
      <T as="title">{saveFailed ? words.notSavedTitle : words.doneTitle}</T>
      <T>{saveFailed ? words.notSaved : file.dropped ? words.donePartly : words.done}</T>
      <NotDurable />
      {!file.joins && <T>{words.settings}</T>}
      {/* The welcome sees that it is over and leads on to Today, so it isn't left behind it. */}
      <Button label={words.today} onPress={() => router.dismissTo(welcome ? "/welcome" : "/")} />
    </>
  );
}

const styles = StyleSheet.create({
  contents: { gap: space.s },
  line: { flexDirection: "row", alignItems: "center", gap: space.s },
  words: { flex: 1 },
  picture: { alignItems: "center" },
  /** Room for the note, so that it covers the picture and not the words. */
  underNote: { paddingBottom: 180 },
});
