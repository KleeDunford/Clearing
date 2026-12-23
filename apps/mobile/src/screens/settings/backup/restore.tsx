import { backup } from "@clearing/content/settings";
import { importChanges } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Notice, Sheet, T } from "@/components";
import { commit, store } from "@/data";
import { pickBackupFile } from "@/services/backup-file";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { space, useTheme } from "@/theme";
import { calendarDay } from "../parts/save-file";
import { Section } from "../parts/section";
import { openBackup } from "./contents";
import type { Opened } from "./contents";

const { restore: words } = backup;

/** Choose a file, see what is in it, and then bring it in. Nothing changes before that. */
export function Restore() {
  const [file, setFile] = useState<Extract<Opened, { status: "ready" }> | null>(null);
  const [result, setResult] = useState<{ kind: "good" | "note" | "problem"; text: string } | null>(
    null,
  );

  async function choose() {
    setResult(null);
    const picked = await pickBackupFile();
    if (picked.status === "cancelled") return;
    if (picked.status === "failed")
      return setResult({ kind: "problem", text: words.problems.cantOpen });
    const opened = openBackup(picked.text, store.getData(), now());
    if (opened.status === "ready") setFile(opened);
    else if (opened.status === "nothingNew") setResult({ kind: "note", text: words.nothingNew });
    else setResult({ kind: "problem", text: words.problems[opened.problem] });
  }

  function bringIn() {
    if (!file) return;
    void commit(importChanges(store.getData(), file.backup, now()));
    tap("done");
    setResult({ kind: "good", text: file.dropped ? words.donePartly : words.done });
    setFile(null);
  }

  return (
    <Section heading={words.heading}>
      <T tone="inkSoft">{words.body}</T>
      <Button kind="secondary" icon="folder" label={words.button} onPress={() => void choose()} />
      {result && (
        <View accessibilityLiveRegion="polite">
          <Notice kind={result.kind}>{result.text}</Notice>
        </View>
      )}
      <Sheet
        open={file !== null}
        onClose={() => setFile(null)}
        title={words.confirmTitle}
        closeButton={false}
      >
        {file && <Contents file={file} />}
        <Button label={words.confirmButton} onPress={bringIn} />
        <Button kind="secondary" label={words.cancel} onPress={() => setFile(null)} />
      </Sheet>
    </Section>
  );
}

function Contents({ file }: { file: Extract<Opened, { status: "ready" }> }) {
  const { color } = useTheme();
  return (
    <>
      <View style={styles.contents}>
        <T>{words.from(calendarDay(file.backup.exportedAt))}</T>
        {words.holds(file.has).map((line) => (
          <View key={line} style={styles.line}>
            <Icon name="check" size={20} color={color.brand} />
            <T style={styles.words}>{line}</T>
          </View>
        ))}
      </View>
      {file.joins && <T tone="inkSoft">{words.joins}</T>}
    </>
  );
}

const styles = StyleSheet.create({
  contents: { gap: space.xs },
  line: { flexDirection: "row", alignItems: "center", gap: space.s },
  words: { flex: 1 },
});
