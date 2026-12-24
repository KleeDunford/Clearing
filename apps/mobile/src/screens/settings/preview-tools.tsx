import { previewWords as words } from "@clearing/content/kit/preview";
import { addDays, journalDateFor, patchMain, settingsOf } from "@clearing/core";
import type { Ms } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState, useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Confirm, Notice, T } from "@/components";
import { commit, store, useNow } from "@/data";
import { clockShift, now, onClockShift, resetClock, shiftClock } from "@/services/clock";
import { eraseAll } from "@/services/erase";
import { exampleDays } from "@/services/example-days";
import { space } from "@/theme";

/** A time on the wall, `days` journal days after `from`. */
function hourOn(from: Ms, days: number, hour: number): Ms {
  const date = addDays(journalDateFor(from), days);
  const [y = 1970, m = 1, d = 1] = date.split("-").map(Number);
  return new Date(y, m - 1, d, hour).getTime();
}
const goTo = (days: number, hour: number) => () => shiftClock(hourOn(now(), days, hour) - now());

/** Takes the place of what is here, but keeps how the app looks. */
async function fill(): Promise<boolean> {
  const { theme, textSize, reduceMotion } = settingsOf(store.getData());
  if ((await eraseAll()) === "failed") return false;
  const at = now();
  await commit([
    ...exampleDays(at),
    patchMain(store.getData(), "settings", { theme, textSize, reduceMotion }, at),
  ]);
  return true;
}

/** For trying a preview build: other times of day, and three weeks of someone's days. */
export function PreviewTools() {
  const time = useNow();
  const shifted = useSyncExternalStore(onClockShift, clockShift) !== 0;
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const when = new Date(time).toLocaleString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  async function start() {
    setAsking(false);
    setState("busy");
    setState((await fill()) ? "done" : "failed");
  }
  return (
    <View style={styles.wrap}>
      <Card tone="wash">
        <T as="heading">{words.heading}</T>
        <T as="small" tone="inkSoft">
          {words.lede}
        </T>
        <T accessibilityLiveRegion="polite">{words.clock.now(when)}</T>
        {time < hourOn(time, 0, 20) && (
          <Button kind="secondary" label={words.clock.tonight} onPress={goTo(0, 20)} />
        )}
        <Button kind="secondary" label={words.clock.morning} onPress={goTo(1, 9)} />
        <Button kind="secondary" label={words.clock.evening} onPress={goTo(1, 20)} />
        {shifted && <Button kind="quiet" label={words.clock.real} onPress={resetClock} />}
        {state === "done" ? (
          <Notice kind="good">
            <T>{words.example.done}</T>
            <Button label={words.example.open} onPress={() => router.dismissTo("/")} />
          </Notice>
        ) : (
          <>
            {state === "failed" && <Notice kind="problem">{words.example.failed}</Notice>}
            <Button
              kind="secondary"
              label={words.example.button}
              busy={state === "busy"}
              onPress={() => setAsking(true)}
            />
          </>
        )}
      </Card>
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={words.example.title}
        body={words.example.body}
        confirmLabel={words.example.confirm}
        cancelLabel={words.example.cancel}
        onConfirm={() => void start()}
      />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { marginTop: space.xxl } });
