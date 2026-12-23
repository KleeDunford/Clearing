import { backup, settings as words } from "@clearing/content/settings";
import { profileOf } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Notice, Screen, Sheet, T } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { eraseAll } from "@/services/erase";
import { useSync } from "@/services/sync";
import { space } from "@/theme";
import { hasEntries } from "./backup/contents";
import { HERE, useSaveFile } from "./parts/save-file";
import { Section } from "./parts/section";
import { useSteady } from "./parts/use-steady";

const { erase } = words;

/** "Start over". Offers a backup first, and says so if anything may still be here. */
export function Erase({ onErased }: { onErased: () => void }) {
  const data = useData();
  const { state } = useSync();
  const file = useSaveFile();
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<"idle" | "busy" | "failed">("idle");
  const steady = useSteady(open);
  const signedIn = state !== "signedOut" && state !== "codeSent";

  async function eraseNow() {
    setProgress("busy");
    if ((await eraseAll()) === "erased") return onErased();
    setProgress("failed");
  }
  const close = () => {
    if (progress === "busy") return;
    setOpen(false);
    setProgress("idle");
  };

  return (
    <Section heading={erase.heading}>
      <T tone="inkSoft">{erase.detail}</T>
      <Button kind="danger" label={erase.button} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={close} title={erase.title} closeButton={false}>
        {progress === "failed" ? (
          <Notice kind="problem">{erase.failed}</Notice>
        ) : (
          <>
            <T>{erase.body[profileOf(data).audience]}</T>
            {signedIn && <T>{erase.signedIn}</T>}
          </>
        )}
        {file.state === "failed" && <Notice kind="problem">{backup.save.failed}</Notice>}
        {file.state === "done" && <Notice kind="good">{backup.save.done[HERE]}</Notice>}
        {/* It stays after a file is made. Nobody can tell whether the file was really kept. */}
        {hasEntries(data) && (
          <Button
            kind="secondary"
            icon="download"
            label={erase.backupFirst}
            busy={file.state === "busy"}
            disabled={progress === "busy"}
            onPress={() => void file.save()}
          />
        )}
        <Button
          kind="danger"
          label={erase.confirm}
          busy={progress === "busy"}
          onPress={() => steady(() => void eraseNow())}
        />
        <Button kind="secondary" label={erase.cancel} onPress={close} />
      </Sheet>
    </Section>
  );
}

/** Said on a page of its own, so nobody has to wonder whether it worked. */
export function Erased({ onNext }: { onNext: () => void }) {
  return (
    <Screen>
      <View style={styles.erased}>
        <Spot name="path" size={160} />
        <T as="title" center accessibilityLiveRegion="polite">
          {erase.done}
        </T>
        <Button label={erase.doneButton} onPress={onNext} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  erased: { flexGrow: 1, justifyContent: "center", alignItems: "center", gap: space.xl },
});
