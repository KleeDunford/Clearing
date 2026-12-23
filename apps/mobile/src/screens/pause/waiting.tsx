import { waitingWords as words } from "@clearing/content/pause";
import { waitingList } from "@clearing/core";
import type { Id, PauseRecord } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Empty, Screen, T } from "@/components";
import { useData, useToday } from "@/data";
import { space, useTheme } from "@/theme";
import { LaterThing, WaitingThing } from "./waiting-thing";

/** /pause/waiting. The things they gave some time. The ones whose day has come are first. */
export function WaitingScreen() {
  const router = useRouter();
  const { color } = useTheme();
  const data = useData();
  const today = useToday();
  // What was waiting when they came in stays where it is, answered or not, so an answer can be
  // seen and changed. Nothing jumps from one list to the other under their finger.
  const [shown, setShown] = useState(() => waitingList(data, today));
  const ids = new Set(shown.map((w) => w.pause.id));
  const added = waitingList(data, today).filter((w) => !ids.has(w.pause.id));
  if (added.length) setShown([...shown, ...added]);

  const now = (due: boolean) =>
    shown.flatMap((w) => {
      const pause: PauseRecord | undefined = data.pauses[w.pause.id];
      return w.due === due && pause ? [{ pause, before: w.pause }] : [];
    });
  const [dueNow, later] = [now(true), now(false)];
  const [open, setOpen] = useState<Id | null>(null);

  if (!dueNow.length && !later.length)
    return (
      <Screen back>
        <Empty art="calendar" title={words.empty.title} body={words.empty.body}>
          <Button label={words.empty.start} onPress={() => router.push("/pause")} />
        </Empty>
      </Screen>
    );

  return (
    <Screen title={words.title} lede={words.lede} back>
      {dueNow.length ? (
        <View style={styles.part}>
          <T as="heading">{words.dueTitle}</T>
          {dueNow.map((w) => (
            <WaitingThing key={w.pause.id} {...w} today={today} />
          ))}
        </View>
      ) : null}
      {later.length ? (
        <View style={styles.part}>
          <T as="heading">{words.laterTitle}</T>
          <View>
            {later.map((w, i) => (
              <View
                key={w.pause.id}
                style={i > 0 && { borderTopWidth: 1, borderTopColor: color.line }}
              >
                <LaterThing
                  {...w}
                  today={today}
                  open={open === w.pause.id}
                  onToggle={() => setOpen(open === w.pause.id ? null : w.pause.id)}
                />
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ part: { gap: space.m, marginTop: space.m } });
