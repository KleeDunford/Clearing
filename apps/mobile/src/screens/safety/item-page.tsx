import { safetyWords } from "@clearing/content/safety";
import { activeRooms, answerSafety, safetySteps } from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { Button, HelpLink, More, Notice, Screen, T } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { useLeave } from "../rooms/leave";
import { AddToRoomSheet } from "./add-to-room";

/** These are about a letter or an alarm. There is no pile to be careful with. */
const NOTHING_TO_MOVE: readonly SafetyItem[] = ["housing", "alarms"];

/** One thing on the safety list: what to do first, how to do it safely, and who to call. */
export function SafetyItemPage({ item }: { item: SafetyItem }) {
  const router = useRouter();
  const leave = useLeave("/safety");
  const data = useData();
  const [adding, setAdding] = useState(false);
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [fixedNow, setFixedNow] = useState(false);
  const words = safetyWords.items[item];
  const state = safetySteps(data).find((s) => s.item === item)!.state;
  const problem = state === "problem";
  const open = problem || state === "unsure" || state === "unanswered";
  const room = addedTo ? data.rooms[addedTo] : null;
  const change = () => router.push(`/safety?ask=${item}`);

  return (
    <Screen
      back
      backTo="/safety"
      footer={
        problem ? (
          <Button
            icon="check"
            label={safetyWords.item.fixed}
            onPress={() => {
              void commit(answerSafety(store.getData(), item, "ok", now()));
              setFixedNow(true);
            }}
          />
        ) : open ? (
          <Button label={safetyWords.item.change} onPress={change} />
        ) : (
          <Button label={safetyWords.item.back} onPress={leave} />
        )
      }
    >
      <View style={styles.head}>
        <T as="label" tone={problem ? "clay" : "inkSoft"}>
          {safetyWords.list.state[state]}
        </T>
        <T as="title">{words.name}</T>
        <T tone="inkSoft">{words.why}</T>
      </View>

      {fixedNow && state === "fixed" ? (
        <View accessibilityLiveRegion="polite">
          <Notice kind="good">{safetyWords.item.fixedNote}</Notice>
        </View>
      ) : null}

      {NOTHING_TO_MOVE.includes(item) ? null : (
        <Notice title={safetyWords.careful.title}>
          <T>{safetyWords.careful.first}</T>
          <More label={safetyWords.careful.more}>
            {safetyWords.careful.items.map((line) => (
              <T key={line}>{line}</T>
            ))}
          </More>
        </Notice>
      )}

      <View style={styles.section}>
        <T as="heading">{safetyWords.fixesTitle}</T>
        {words.fixes.map((fix, i) => (
          <View key={fix} style={styles.fix}>
            <T as="heading" tone="brand" accessibilityRole="text" style={styles.number}>
              {i + 1}
            </T>
            <T style={styles.words}>{fix}</T>
          </View>
        ))}
        {room ? (
          <View accessibilityLiveRegion="polite" style={styles.section}>
            <Notice kind="good">{safetyWords.addToRoom.added(room.name)}</Notice>
            <Button
              kind="secondary"
              label={safetyWords.addToRoom.open(room.name)}
              onPress={() => router.push(`/room/${room.id}`)}
            />
          </View>
        ) : open && activeRooms(data).length ? (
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
        {words.phone ? (
          <Button
            kind="secondary"
            icon="phone"
            label={words.phone.label}
            onPress={() => Linking.openURL(`tel:${words.phone!.number.replaceAll("-", "")}`)}
          />
        ) : null}
      </View>

      <View>
        {problem || !open ? (
          <Button kind="quiet" label={safetyWords.item.change} onPress={change} />
        ) : null}
        <HelpLink />
      </View>
      <AddToRoomSheet
        item={item}
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={setAddedTo}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.xs },
  section: { gap: space.m },
  fix: { flexDirection: "row", gap: space.m },
  number: { width: 24 },
  words: { flex: 1 },
});
