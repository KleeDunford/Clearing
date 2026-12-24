import { kitWords } from "@clearing/content/kit";
import { backup as words } from "@clearing/content/settings";
import { profileOf, settingsOf } from "@clearing/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Columns, Heading, More, Notice, Screen, Section, T } from "@/components";
import { StepSwap } from "@/components/motion";
import { useData, useStoreState } from "@/data";
import { NotDurable } from "@/screens/today/not-durable";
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
        {step.at === "home" && <Home onFile={(file) => setStep({ at: "file", file })} />}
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

function Home({ onFile }: { onFile: (file: ChosenFile) => void }) {
  // On a new or erased device there is nothing to save, and a file to bring back.
  const data = useData();
  const started = hasEntries(data);
  const mine = profileOf(data).audience === "me";
  return (
    <>
      <Heading title={words.title} lede={words.lede} />
      <NotDurable />
      <CantOpen started={started} />
      <Columns>
        {started && <Save />}
        <Choose first={!started} onFile={onFile} />
        {isSyncConfigured && <Online />}
      </Columns>
      {mine && (
        <More label={words.photos.heading}>
          <T>{words.photos.body}</T>
          <T>{words.photos.tip}</T>
        </More>
      )}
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
  const { state, save } = useSaveFile();
  const { save: text } = words;
  return (
    <Section title={text.heading} note={text.body[profileOf(data).audience]}>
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
    </Section>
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
