import { backup as words } from "@clearing/content/settings";
import { settingsOf } from "@clearing/core";
import { useRouter } from "expo-router";
import { Platform } from "react-native";
import { Button, More, Notice, Screen, T } from "@/components";
import { useData } from "@/data";
import { isSyncConfigured, useSync } from "@/services/sync";
import { calendarDay, useSaveFile } from "../parts/save-file";
import { Section } from "../parts/section";
import { Restore } from "./restore";

export function BackupScreen() {
  return (
    <Screen title={words.title} lede={words.lede} back backTo="/settings">
      <Save />
      <Restore />
      <More label={words.photos.heading}>
        <T>{words.photos.body}</T>
        <T>{words.photos.tip}</T>
      </More>
      {isSyncConfigured && <Online />}
    </Screen>
  );
}

function Save() {
  const { backedUpAt } = settingsOf(useData());
  const { state, save } = useSaveFile();
  const { save: text } = words;
  return (
    <Section heading={text.heading}>
      <T>{text.body}</T>
      <T>{text.careful}</T>
      <Button
        icon="download"
        label={text.button}
        busy={state === "busy"}
        onPress={() => void save()}
      />
      {state === "failed" ? <Notice kind="problem">{text.failed}</Notice> : null}
      {state === "done" ? (
        <Notice kind="good">{text.done}</Notice>
      ) : backedUpAt ? (
        <T as="small" tone="inkSoft" center>
          {text.last(calendarDay(backedUpAt))}
        </T>
      ) : null}
      {Platform.OS === "web" && (
        <T as="small" tone="inkSoft">
          {text.browser}
        </T>
      )}
    </Section>
  );
}

function Online() {
  const router = useRouter();
  const { state } = useSync();
  const on = state !== "signedOut" && state !== "codeSent";
  const { online } = words;
  return (
    <Section heading={online.heading}>
      <T>{on ? online.on : online.body}</T>
      <Button
        kind="secondary"
        label={on ? online.manage : online.button}
        onPress={() => router.push("/settings/account")}
      />
    </Section>
  );
}
