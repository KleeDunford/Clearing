import { safetyWords } from "@clearing/content/safety";
import { activeRooms, answerSafety, safetySteps } from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { Button, HelpLink, Icon, More, Notice, Screen, T } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { space, useTheme } from "@/theme";
import { useLeave } from "../rooms/leave";
import { AddToRoomSheet } from "./add-to-room";

/** These are about a letter or an alarm. There is no pile to be careful with. */
const NOTHING_TO_MOVE: readonly SafetyItem[] = ["housing", "alarms"];

/** The second half of a double tap lands within this. */
const DOUBLE_TAP_MS = 700;

/** One thing on the safety list: what to do first, how to do it safely, and who to call. */
export function SafetyItemPage({ item }: { item: SafetyItem }) {
  const router = useRouter();
  const leave = useLeave("/safety");
  const { color } = useTheme();
  const data = useData();
  const [adding, setAdding] = useState(false);
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [fixedNow, setFixedNow] = useState(false);
  const words = safetyWords.items[item];
  const state = safetySteps(data).find((s) => s.item === item)!.state;
  const open = state === "problem" || state === "unsure" || state === "unanswered";
  const room = addedTo ? data.rooms[addedTo] : null;
  const change = () => router.push(`/safety?ask=${item}`);

  // The button at the bottom changes under the finger, here and when the sheet closes over it. A
  // double tap must not mark something as fixed, or undo it, by accident.
  const changedAt = useRef(0);
  const steady = (go: () => void) => {
    if (now() - changedAt.current > DOUBLE_TAP_MS) go();
  };
  const markFixed = (fixed: boolean) => {
    changedAt.current = now();
    tap(fixed ? "done" : "choice");
    void commit(answerSafety(store.getData(), item, fixed ? "ok" : "problem", now()));
    setFixedNow(fixed);
  };

  return (
    <Screen
      back
      backTo="/safety"
      footer={
        state === "problem" ? (
          <Button
            icon="check"
            label={safetyWords.item.fixed}
            onPress={() => steady(() => markFixed(true))}
          />
        ) : open ? (
          <Button label={safetyWords.item.looked} onPress={change} />
        ) : (
          <>
            {/* Down here, because this is where they are looking when they mark it. */}
            {fixedNow && state === "fixed" ? (
              <View accessibilityLiveRegion="polite" style={styles.fixed}>
                <Icon name="check-circle" color={color.brand} />
                <T as="strong" tone="brand" style={styles.shrink}>
                  {safetyWords.item.fixedNote}
                </T>
              </View>
            ) : null}
            <Button label={safetyWords.item.back} onPress={() => steady(leave)} />
            {fixedNow && state === "fixed" ? (
              <Button
                kind="quiet"
                label={safetyWords.item.undo}
                onPress={() => steady(() => markFixed(false))}
              />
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
          <More label={safetyWords.careful.more}>
            {safetyWords.careful.items.map((line) => (
              <T key={line}>{line}</T>
            ))}
          </More>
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
            {!open ? null : room ? (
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
            ) : activeRooms(data).length ? (
              <Button
                kind="secondary"
                icon="plus"
                label={safetyWords.addToRoom.button}
                onPress={() => setAdding(true)}
              />
            ) : null}
          </View>

          <View style={styles.section}>
            <T as="heading">{safetyWords.callTitle}</T>
            <T>{words.call}</T>
            {words.phone ? <PhoneButton {...words.phone} /> : null}
          </View>
        </>
      )}

      <View>
        {state === "unsure" || state === "unanswered" ? null : (
          <Button kind="quiet" label={safetyWords.item.change} onPress={change} />
        )}
        <HelpLink />
      </View>
      <AddToRoomSheet
        item={item}
        open={adding}
        onClose={() => {
          changedAt.current = now();
          setAdding(false);
        }}
        onAdded={setAddedTo}
      />
    </Screen>
  );
}

/** Opens the phone with the number in it. The phone still asks, or waits for the call button. */
function PhoneButton({ label, number }: { label: string; number: string }) {
  return (
    <Button
      kind="secondary"
      icon="phone"
      label={label}
      hint={number}
      onPress={() => {
        // A tablet or a computer may have nothing to call with. The number is in the text above.
        Linking.openURL(`tel:${number.replaceAll("-", "")}`).catch(() => {});
      }}
    />
  );
}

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
