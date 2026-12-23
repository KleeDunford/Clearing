import { clockLabel, notifications, reminders as words } from "@clearing/content/settings";
import { applyChanges, EVERY_DAY, patchMain, profileOf, settingsOf } from "@clearing/core";
import type { Data, Ms } from "@clearing/core";
import { Redirect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { Button, Card, Empty, Screen, T } from "@/components";
import { commit, store, useData, useNow, useToday } from "@/data";
import { now } from "@/services/clock";
import { reminderPermission, setReminder } from "@/services/reminders";
import type { ReminderKind } from "@/services/reminders";
import { planReminders } from "@/services/reminder-plan";
import { space } from "@/theme";
import { LockScreen } from "../parts/lock-screen";
import { Section } from "../parts/section";
import { declineNudge, nudgeOffer } from "./nudge-offer";
import { Reminder } from "./reminder";

type Permission = Awaited<ReturnType<typeof reminderPermission>>;

/** What the phone says now. It can change in its own settings, so it is read again on return. */
function usePermission() {
  const [permission, setPermission] = useState<Permission | null>(null);
  const read = useCallback(() => {
    reminderPermission().then(setPermission, () => setPermission("blocked"));
  }, []);
  useEffect(() => {
    read();
    const sub = AppState.addEventListener("change", (state) => state === "active" && read());
    return () => sub.remove();
  }, [read]);
  return [permission, read] as const;
}

export function RemindersScreen() {
  const data = useData();
  const [permission, read] = usePermission();
  const { reminder, nudge } = settingsOf(data);

  // A supporter has no evening look-back, and the phone holds no reminders for them.
  if (profileOf(data).audience === "supporter") return <Redirect href="/settings" />;
  if (permission === null)
    return (
      <Screen title={words.title} back backTo="/settings">
        {null}
      </Screen>
    );
  if (permission === "notSupported")
    return (
      <Screen title={words.title} back backTo="/settings">
        <Empty art="phone" body={words.browser} />
      </Screen>
    );

  const cantRing = permission !== "allowed";
  const shown = (["reminder", "nudge"] as const).filter((kind) => settingsOf(data)[kind].on);
  return (
    <Screen title={words.title} lede={words.lede} back backTo="/settings">
      {permission === "canAsk" && !reminder.on && !nudge.on && (
        <T tone="inkSoft">{words.permission.ask}</T>
      )}
      <Reminder kind="reminder" cantRing={cantRing} onAsked={read} />
      {/* Two that can't ring are one problem: it is said once, at the first. */}
      <Reminder kind="nudge" cantRing={cantRing && !reminder.on} onAsked={read}>
        <Suggestion onAsked={read} />
      </Reminder>
      <Section heading={words.preview.heading}>
        <View style={styles.previews}>
          {(shown.length ? shown : (["reminder"] as const)).map((kind) => (
            <NextOne key={kind} kind={kind} data={data} />
          ))}
        </View>
        <T as="small" tone="inkSoft">
          {words.preview.detail}
        </T>
      </Section>
    </Screen>
  );
}

/** A nudge at the time their own notes point to. Offered, and quiet for a long while after a no. */
function Suggestion({ onAsked }: { onAsked: () => void }) {
  const offer = nudgeOffer(useData(), useToday());
  const today = useToday();
  if (!offer) return null;
  const { time, weekdays } = offer;
  return (
    <Card tone="goldWash">
      <T>{words.nudge.suggestion(offer.weekday, offer.part)}</T>
      <Button
        label={words.nudge.accept}
        kind="secondary"
        onPress={() => void setReminder("nudge", { on: true, time, weekdays }).then(onAsked)}
      />
      <Button
        label={words.nudge.decline}
        kind="quiet"
        onPress={() => void commit(declineNudge(store.getData(), today, now()))}
      />
    </Card>
  );
}

function NextOne({ kind, data }: { kind: ReminderKind; data: Data }) {
  const { time, body } = nextReminder(data, kind, useNow());
  return <LockScreen body={body} time={clockLabel(time)} />;
}

/** The very words the phone will show next, or would if it were turned on. */
function nextReminder(data: Data, kind: ReminderKind, at: Ms) {
  const choice = settingsOf(data)[kind];
  const weekdays = choice.weekdays.length ? choice.weekdays : [...EVERY_DAY];
  const on = patchMain(data, "settings", { [kind]: { ...choice, weekdays, on: true } }, at);
  const plan = planReminders(applyChanges(data, [on]), { ...notifications, channel: "" }, at);
  const next = plan.find((r) => r.id.startsWith(`${kind}/`));
  return { time: choice.time, body: next?.body ?? "" };
}

const styles = StyleSheet.create({ previews: { gap: space.s } });
