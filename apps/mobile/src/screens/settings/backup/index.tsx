import { kitWords } from "@clearing/content/kit";
import { backup as words } from "@clearing/content/settings";
import { profileOf, settingsOf } from "@clearing/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Columns,
  Heading,
  More,
  Notice,
  say,
  Screen,
  Section,
  T,
} from "@/components";
import { StepSwap } from "@/components/motion";
import { useData, useStoreState } from "@/data";
import { NotDurable } from "@/screens/today/not-durable";
import { useKept } from "@/services/keep-storage";
import { canShare, copyText, shareText } from "@/services/share";
import { isSyncConfigured, useSync } from "@/services/sync";
import { space } from "@/theme";
import { calendarDay, HERE, useSaveFile } from "../parts/save-file";
import { hasEntries } from "./contents";
import { BringIn, BroughtIn, Choose } from "./restore";
import type { ChosenFile } from "./restore";

type Step =
  | { at: "home" }
  /** A file was chosen, and nothing has changed yet. */
  | { at: "file"; file: ChosenFile }
  | { at: "done"; file: ChosenFile };

/** `/settings/backup`, also from the welcome (`?from=welcome`), which then takes them on. */
export function BackupScreen() {
  const welcome = useLocalSearchParams<{ from?: string }>().from === "welcome";
  const [step, setStep] = useState<Step>({ at: "home" });
  const home = () => setStep({ at: "home" });
  return (
    <Screen
      back={step.at === "home" ? true : home}
      backTo={welcome ? "/welcome" : "/settings"}
      wide={step.at === "home"}
    >
      <StepSwap stepKey={step.at} direction={step.at === "home" ? "back" : "forward"}>
        {step.at === "home" && (
          <Home welcome={welcome} onFile={(file) => setStep({ at: "file", file })} />
        )}
        {step.at === "file" && (
          <BringIn
            file={step.file}
            onDone={() => setStep({ at: "done", file: step.file })}
            onCancel={home}
          />
        )}
        {step.at === "done" && <BroughtIn file={step.file} welcome={welcome} />}
      </StepSwap>
    </Screen>
  );
}

function Home({ welcome, onFile }: { welcome: boolean; onFile: (file: ChosenFile) => void }) {
  const started = hasEntries(useData());
  const { unreadable } = useStoreState();
  const kept = useKept();
  // Somebody who starts with a file, on a new or an erased device: that file, and nothing else.
  if (!unreadable && (welcome || !started)) return <Choose alone onFile={onFile} />;
  return (
    <>
      <Heading
        title={words.title}
        lede={words.lede[HERE === "phone" ? "phone" : kept ? "kept" : "mayClear"]}
      />
      <NotDurable />
      <CantOpen started={started} />
      <Columns>
        {started && <Save />}
        <Choose alone={false} onFile={onFile} />
        {isSyncConfigured && <Online />}
      </Columns>
    </>
  );
}

/** What can still be done when some of what they saved couldn't be read. */
function CantOpen({ started }: { started: boolean }) {
  const { unreadable } = useStoreState();
  if (!unreadable) return null;
  const { body, save, bring } = words.unreadable;
  return (
    <Notice title={kitWords.unreadable.title}>
      <View style={styles.help}>
        <T>{body}</T>
        {started && <T>{save}</T>}
        <T>{bring}</T>
      </View>
    </Notice>
  );
}

function Save() {
  const data = useData();
  const { backedUpAt } = settingsOf(data);
  const { audience, roadmap } = profileOf(data);
  // A helper can't add photos, but may have some from when they used Clearing for themselves.
  const photos = audience === "me" || roadmap.length > 0;
  const { state, save } = useSaveFile();
  const { save: text } = words;
  return (
    <Section title={text.heading} note={photos ? `${text.body} ${text.photos}` : text.body}>
      <Button
        icon="download"
        label={text.button}
        busy={state === "busy"}
        onPress={() => void save()}
      />
      {state === "failed" && <Notice kind="problem">{text.failed}</Notice>}
      {state === "done" ? (
        <Notice kind="good">{text.done[HERE]}</Notice>
      ) : (
        <T as="small" tone="inkSoft">
          {text.where[HERE]}
        </T>
      )}
      {backedUpAt && state !== "done" ? (
        <T as="small" tone="inkSoft">
          {text.last(calendarDay(backedUpAt))}
        </T>
      ) : null}
      <AskSomeone />
    </Section>
  );
}

/** A message that says what to press, for whoever looks after their phone. */
function AskSomeone() {
  const { title, message, send, copy, copied, failed } = words.help;
  const [outcome, setOutcome] = useState<"copied" | "failed" | null>(null);
  async function copyIt() {
    const ok = await copyText(message);
    setOutcome(ok ? "copied" : "failed");
    if (ok) say(copied);
  }
  async function sendIt() {
    const result = await shareText(message);
    setOutcome(result === "copied" || result === "failed" ? result : null);
  }
  return (
    <More label={title}>
      <Card>
        <T selectable>{message}</T>
      </Card>
      {canShare() ? <Button kind="secondary" icon="send" label={send} onPress={sendIt} /> : null}
      <Button kind="secondary" icon="copy" label={copy} onPress={copyIt} />
      {outcome === "copied" ? <Notice kind="good">{copied}</Notice> : null}
      {outcome === "failed" ? <Notice kind="problem">{failed}</Notice> : null}
    </More>
  );
}

function Online() {
  const router = useRouter();
  const { state } = useSync();
  const on = state !== "signedOut" && state !== "codeSent";
  const { online } = words;
  return (
    <Section title={online.heading} note={on ? online.on : online.body}>
      <Button
        kind="secondary"
        label={on ? online.manage : online.button}
        onPress={() => router.push("/settings/account")}
      />
    </Section>
  );
}

const styles = StyleSheet.create({ help: { gap: space.m } });
