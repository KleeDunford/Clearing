import { backup, reminders, settings as words } from "@clearing/content/settings";
import { hopeOf, isShort, openLetter, patchMain, profileOf, settingsOf } from "@clearing/core";
import type { Settings } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform } from "react-native";
import { Columns, Line, Lines, Screen, Sections, TextSizes } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { isSyncConfigured, useSync } from "@/services/sync";
import { Erase, Erased } from "./erase";
import { Look } from "./look";
import { Rows, SwitchRow } from "./parts/rows";
import { calendarDay } from "./parts/save-file";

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
    <Screen title={words.title} back wide>
      <Columns>
        <Sections>
          <TextSizes />
          <Look change={change} />
          <Rows>
            <SwitchRow
              {...daily.discreet}
              on={settings.discreet}
              onChange={(discreet) => change({ discreet })}
            />
            {mine && (
              <SwitchRow
                title={daily.short.title}
                detail={
                  settings.shortLookBack === undefined && openLetter(data)
                    ? daily.short.forLetter
                    : daily.short.detail
                }
                on={isShort(data)}
                onChange={(shortLookBack) => change({ shortLookBack })}
              />
            )}
          </Rows>
        </Sections>
        <Sections>
          <Pages mine={mine} settings={settings} />
          <Erase onErased={() => setErased(true)} />
        </Sections>
      </Columns>
      {PreviewTools && <PreviewTools />}
    </Screen>
  );
}

/** The pages behind this one, and who it is all for. */
function Pages({ mine, settings }: { mine: boolean; settings: Settings }) {
  const router = useRouter();
  const data = useData();
  const hope = hopeOf(data);
  return (
    <Lines>
      {mine && (
        <Line
          title={pages.hope.title}
          own={hope || undefined}
          detail={hope ? undefined : pages.hope.none}
          onPress={() => router.push("/settings/hope")}
        />
      )}
      {mine && <Reminders settings={settings} />}
      <Line
        title={pages.backup.title}
        detail={
          settings.backedUpAt
            ? backup.save.last(calendarDay(settings.backedUpAt))
            : pages.backup.none
        }
        onPress={() => router.push("/settings/backup")}
      />
      {isSyncConfigured && <Account />}
      <Line {...pages.privacy} onPress={() => router.push("/settings/privacy")} />
      <Line {...pages.about} onPress={() => router.push("/settings/about")} />
      <Line
        title={words.who.title}
        detail={words.who.now[profileOf(data).audience]}
        onPress={() => router.push("/settings/who")}
      />
    </Lines>
  );
}

/** The times that are on. A browser can't remind anybody: it says so here, and there is no page. */
function Reminders({ settings }: { settings: Settings }) {
  const router = useRouter();
  const { title, off } = pages.reminders;
  if (Platform.OS === "web") return <Line title={title} detail={reminders.browser} />;
  const on = [settings.reminder, settings.nudge].filter((r) => r.on && r.weekdays.length);
  return (
    <Line
      title={title}
      detail={on.map((r) => reminders.summary(r.time, r.weekdays)).join("\n") || off}
      onPress={() => router.push("/settings/reminders")}
    />
  );
}

function Account() {
  const router = useRouter();
  const sync = useSync();
  const { title, attention, signedOut } = pages.account;
  const signedIn = sync.state !== "signedOut" && sync.state !== "codeSent";
  const trouble = sync.state === "problem" || sync.problem === "signedOut";
  return (
    <Line
      title={title}
      detail={trouble ? attention : signedIn ? (sync.email ?? "") : signedOut}
      onPress={() => router.push("/settings/account")}
    />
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
