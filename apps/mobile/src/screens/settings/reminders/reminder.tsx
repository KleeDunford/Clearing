import { reminders as words } from "@clearing/content/settings";
import { EVERY_DAY, settingsOf } from "@clearing/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Notice, T, Tap, useSay } from "@/components";
import { useData } from "@/data";
import { setReminder } from "@/services/reminders";
import type { ReminderChoice, ReminderKind } from "@/services/reminders";
import { space, useTheme } from "@/theme";
import { SwitchRow } from "../parts/rows";
import { TimePicker } from "../parts/time-picker";
import { Weekdays } from "../parts/weekdays";

/** One reminder: on or off, and when. Each change is saved as it is made. */
export function Reminder({
  kind,
  cantRing,
  onAsked,
  children,
}: {
  kind: ReminderKind;
  /** The phone is keeping notifications off. */
  cantRing: boolean;
  /** The phone may have asked its question: read the permission again. */
  onAsked: () => void;
  /** Shown while it is off. */
  children?: ReactNode;
}) {
  const { color } = useTheme();
  const choice = settingsOf(useData())[kind];
  const [open, setOpen] = useState(false);
  const [denied, setDenied] = useState(false);
  const blocked = choice.on ? cantRing : denied;

  async function set(change: Partial<ReminderChoice>) {
    const { status } = await setReminder(kind, change);
    setDenied(status === "denied");
    onAsked();
    return status;
  }
  async function turn(on: boolean) {
    // A nudge starts with no days at all. On, it needs some to begin from.
    const weekdays = choice.weekdays.length ? choice.weekdays : [...EVERY_DAY];
    const status = await set(on ? { on, weekdays } : { on });
    setOpen(status === "on");
  }
  /** Some phones ask once more. If this one doesn't, its settings are the only place left. */
  async function allow() {
    const result = await setReminder(kind, { on: true });
    setDenied(result.status === "denied");
    onAsked();
    if (result.status === "denied") await result.openSettings();
  }

  const summary = words.summary(choice.time, choice.weekdays);
  useSay(choice.on && open ? summary : null);
  const text = kind === "reminder" ? words.evening : words.nudge;
  return (
    <View style={[styles.wrap, { borderBottomColor: color.line }]}>
      <SwitchRow title={text.title} detail={text.detail} on={choice.on} onChange={turn} alone />
      {blocked && (
        <Notice kind="problem" title={words.permission.blockedTitle}>
          <T>{words.permission.blocked}</T>
          <Button kind="secondary" label={words.permission.open} onPress={() => void allow()} />
        </Notice>
      )}
      {choice.on ? (
        <>
          <View>
            <T as="heading" accessibilityRole="none">
              {summary}
            </T>
            <Tap
              onPress={() => setOpen(!open)}
              accessibilityState={{ expanded: open }}
              aria-expanded={open}
              style={styles.change}
            >
              <T as="label" tone="brand" style={styles.words}>
                {words.change}
              </T>
              <Icon name={open ? "chevron-up" : "chevron-down"} color={color.brand} />
            </Tap>
          </View>
          {!choice.weekdays.length && <Notice>{words.noDays}</Notice>}
          {open && (
            <>
              <TimePicker time={choice.time} onChange={(time) => void set({ time })} />
              <Weekdays value={choice.weekdays} onChange={(weekdays) => void set({ weekdays })} />
            </>
          )}
        </>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m, paddingBottom: space.m, borderBottomWidth: 1 },
  change: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: space.s },
  words: { flexShrink: 1 },
});
