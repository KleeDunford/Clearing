import type { HelpAction } from "@clearing/content/help";
import { safetyWords } from "@clearing/content/safety";
import { activeRooms, answerSafety, finishSteps, reopenSteps, safetySteps } from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, HelpLink, Icon, More, Notice, Screen, T } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { space, useTheme } from "@/theme";
import { Actions } from "../help/actions";
import { canCall } from "../help/device";
import { useLeave } from "../rooms/leave";
import { AddToRoomSheet, stepsLeft } from "./add-to-room";
import { CarefulWith } from "./careful-with";

/** These are about a letter or an alarm. There is no pile to be careful with. */
const NOTHING_TO_MOVE: readonly SafetyItem[] = ["housing", "alarms"];

/** One thing on the safety list: what to do first, how to do it safely, and who to call. */
export function SafetyItemPage({ item }: { item: SafetyItem }) {
  const router = useRouter();
  const leave = useLeave("/safety");
  const { color } = useTheme();
  const data = useData();
  const [adding, setAdding] = useState(false);
  /** When they marked it fixed, in this visit. */
  const [fixedAt, setFixedAt] = useState<number | null>(null);
  const words = safetyWords.items[item];
  const state = safetySteps(data).find((s) => s.item === item)!.state;
  const open = state === "problem" || state === "unsure" || state === "unanswered";
  const rooms = activeRooms(data);
  const left = stepsLeft(rooms, words.fixes);
  /** The room where some of these steps wait, also when they come back another day. */
  const room = rooms.find((r) => stepsLeft([r], words.fixes).length < words.fixes.length);
  const change = () => router.push(`/safety?ask=${item}`);

  // The button at the bottom becomes another one.
  useChanged(state);
  const markFixed = (fixed: boolean) => {
    tap(fixed ? "done" : "choice");
    const before = store.getData();
    const at = now();
    // The steps they put in a room for this are done with too, until they take it back.
    const steps = fixed
      ? finishSteps(before, words.fixes, at)
      : fixedAt
        ? reopenSteps(before, words.fixes, fixedAt, at)
        : [];
    void commit([...answerSafety(before, item, fixed ? "ok" : "problem", at), ...steps]);
    setFixedAt(fixed ? at : null);
  };

  return (
    <Screen
      back
      backTo="/safety"
      footer={
        state === "problem" ? (
          <Button icon="check" label={safetyWords.item.fixed} onPress={() => markFixed(true)} />
        ) : open ? (
          <Button label={safetyWords.item.looked} onPress={change} />
        ) : (
          <>
            {/* Down here, because this is where they are looking when they mark it. */}
            {fixedAt && state === "fixed" ? (
              <View accessibilityLiveRegion="polite" style={styles.fixed}>
                <Icon name="check-circle" color={color.brand} />
                <T as="strong" tone="brand" style={styles.shrink}>
                  {safetyWords.item.fixedNote}
                </T>
              </View>
            ) : null}
            <Button label={safetyWords.item.back} onPress={leave} />
            {fixedAt && state === "fixed" ? (
              <Button kind="quiet" label={safetyWords.item.undo} onPress={() => markFixed(false)} />
            ) : null}
          </>
        )
      }
    >
      <View style={styles.head}>
        <T as="label" tone={state === "problem" ? "gold" : "inkSoft"}>
          {safetyWords.list.state[state]}
        </T>
        <T as="title">{words.name}</T>
        <T tone="inkSoft">{words.why}</T>
      </View>

      {open && !NOTHING_TO_MOVE.includes(item) ? (
        <Notice title={safetyWords.careful.title}>
          <T>{safetyWords.careful.first}</T>
          <T>{safetyWords.careful.stop}</T>
          <More label={safetyWords.careful.more}>
            {safetyWords.careful.items.map((line) => (
              <T key={line}>{line}</T>
            ))}
          </More>
          <CarefulWith />
        </Notice>
      ) : null}

      {state === "na" ? null : (
        <>
          <View style={styles.section}>
            <T as="heading">{open ? safetyWords.fixesTitle : safetyWords.fixesLaterTitle}</T>
            {words.fixes.map((fix, i) => (
              <View key={fix} style={styles.fix}>
                <T as="heading" tone="brand" accessibilityRole="text" style={styles.number}>
                  {i + 1}
                </T>
                <T style={styles.words}>{fix}</T>
              </View>
            ))}
            {open && room ? (
              <>
                <View accessibilityLiveRegion="polite">
                  <Notice kind="good">{safetyWords.addToRoom.added(room.name)}</Notice>
                </View>
                <Button
                  kind="secondary"
                  label={safetyWords.addToRoom.open(room.name)}
                  onPress={() => router.push(`/room/${room.id}`)}
                />
              </>
            ) : null}
            {open && rooms.length && left.length ? (
              <Button
                kind={room ? "quiet" : "secondary"}
                icon="plus"
                label={room ? safetyWords.addToRoom.more : safetyWords.addToRoom.button}
                onPress={() => setAdding(true)}
              />
            ) : null}
          </View>

          <View style={styles.section}>
            <T as="heading">{safetyWords.callTitle}</T>
            <T>{words.call}</T>
            {/* The number is in the words above, for a device that can't call. */}
            {words.phone && canCall() ? <Actions actions={[call(words.phone)]} /> : null}
          </View>
        </>
      )}

      <View>
        {state === "unsure" || state === "unanswered" ? null : (
          <Button kind="quiet" label={safetyWords.item.change} onPress={change} />
        )}
        <HelpLink />
      </View>
      <AddToRoomSheet item={item} open={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}

/** The same button as in Help: it shows the number to use on any phone if nothing opens. */
const call = ({ label, number }: { label: string; number: string }): HelpAction => ({
  kind: "call",
  label,
  spoken: label.includes(number) ? label : `${label}, ${number}`,
  href: `tel:${number}`,
});

const styles = StyleSheet.create({
  head: { gap: space.xs },
  section: { gap: space.m, marginTop: space.s },
  fix: { flexDirection: "row", gap: space.m },
  number: { width: 26 },
  words: { flex: 1 },
  fixed: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: space.s,
    paddingBottom: space.xs,
  },
  shrink: { flexShrink: 1 },
});
