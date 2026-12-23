import { backup, reminders, settings as words } from "@clearing/content/settings";
import { patchMain, profileOf, settingsOf } from "@clearing/core";
import type { Settings } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform } from "react-native";
import { Screen } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { isSyncConfigured, useSync } from "@/services/sync";
import { Erase, Erased } from "./erase";
import { Look } from "./look";
import { LinkRow, Rows, SwitchRow } from "./parts/rows";
import { calendarDay } from "./parts/save-file";
import { Section } from "./parts/section";
import { Who } from "./who";

const { pages, daily } = words;

/** Saved as it is changed: there is no Save button to forget. */
const change = (patch: Partial<Settings>) =>
  void commit([patchMain(store.getData(), "settings", patch, now())]);

export function SettingsScreen() {
  const router = useRouter();
  const [erased, setErased] = useState(false);
  const data = useData();
  const settings = settingsOf(data);
  const mine = profileOf(data).audience === "me";

  if (erased) return <Erased onNext={() => router.dismissTo("/")} />;

  return (
    <Screen title={words.title} back>
      <Pages mine={mine} settings={settings} />
      <Look change={change} />
      {mine && (
        <Section heading={daily.heading}>
          <Rows>
            <SwitchRow
              {...daily.short}
              on={!!settings.shortLookBack}
              onChange={(shortLookBack) => change({ shortLookBack })}
            />
            <SwitchRow
              {...daily.discreet}
              on={settings.discreet}
              onChange={(discreet) => change({ discreet })}
            />
          </Rows>
        </Section>
      )}
      <Who />
      <Erase onErased={() => setErased(true)} />
      {PreviewTools && <PreviewTools />}
    </Screen>
  );
}

function Pages({ mine, settings }: { mine: boolean; settings: Settings }) {
  const router = useRouter();
  const sync = useSync();
  const on = [settings.reminder, settings.nudge].filter((r) => r.on && r.weekdays.length);
  const signedIn = sync.state !== "signedOut" && sync.state !== "codeSent";
  return (
    <Rows>
      <LinkRow {...pages.help} icon="life-buoy" onPress={() => router.push("/help")} />
      {mine && (
        <LinkRow
          icon="bell"
          title={pages.reminders.title}
          detail={
            Platform.OS === "web"
              ? pages.reminders.browser
              : on.map((r) => reminders.summary(r.time, r.weekdays)).join("\n") ||
                pages.reminders.off
          }
          onPress={() => router.push("/settings/reminders")}
        />
      )}
      <LinkRow
        icon="save"
        title={pages.backup.title}
        detail={
          settings.backedUpAt
            ? backup.save.last(calendarDay(settings.backedUpAt))
            : pages.backup.never
        }
        onPress={() => router.push("/settings/backup")}
      />
      {isSyncConfigured && (
        <LinkRow
          icon="user"
          title={pages.account.title}
          detail={
            sync.state === "problem" || sync.problem === "signedOut"
              ? pages.account.attention
              : signedIn
                ? (sync.email ?? "")
                : pages.account.signedOut
          }
          onPress={() => router.push("/settings/account")}
        />
      )}
      <LinkRow {...pages.privacy} icon="lock" onPress={() => router.push("/settings/privacy")} />
      <LinkRow {...pages.about} icon="feather" onPress={() => router.push("/settings/about")} />
    </Rows>
  );
}

/**
 * Left out of a normal build altogether. The condition is written out here and not imported, or
 * the bundler could not see that the rest is never used.
 */
const PreviewTools: (() => React.ReactNode) | null =
  __DEV__ || process.env.EXPO_PUBLIC_PREVIEW === "1"
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require("./preview-tools") as typeof import("./preview-tools")).PreviewTools
    : null;
