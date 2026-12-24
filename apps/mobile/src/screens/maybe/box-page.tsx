import {
  answerLeaving,
  deleteMaybeBox,
  dropDraft,
  isLeavingBox,
  isOpenBox,
  keepMaybeLook,
  undoLeaving,
} from "@clearing/core";
import type { LeavingAnswer, LeavingPlan, MaybeBox } from "@clearing/core";
import { maybeFinish, maybeWords } from "@clearing/content/maybe";
import { today as todayWords } from "@clearing/content/today";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Screen, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { BoxLabel } from "./box-fields";

/**
 * A box whose day hasn't come, or one that has been decided. Nothing is asked here. One that is on
 * its way out can be said to have left, or kept after all, before anybody asks.
 */
export function BoxPage({
  box,
  onLook,
  onChange,
  onRemoved,
}: {
  box: MaybeBox;
  onLook: () => void;
  onChange: () => void;
  onRemoved: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const open = isOpenBox(box);
  const { confirmRemove } = maybeWords;
  const today = useToday();
  const leaving = isLeavingBox(box);
  const [answered, setAnswered] = useState<{ said: string; before: LeavingPlan } | null>(null);
  const ref = { from: "maybeBox", id: box.id } as const;
  const { letGo } = todayWords;
  const answer = (it: Exclude<LeavingAnswer, "tomorrow">) => {
    if (box.letGoPlan) setAnswered({ said: letGo.said[it], before: box.letGoPlan });
    void commit(answerLeaving(store.getData(), ref, it, now()));
  };
  const undo = () => {
    if (answered) void commit(undoLeaving(store.getData(), ref, answered.before, now()));
    setAnswered(null);
  };
  const { body, leaves } = maybeFinish(box, today);
  return (
    <Screen
      back
      backTo="/maybe"
      title={open ? maybeWords.waitingTitle : box.label || maybeWords.noName}
      footer={
        open ? (
          <Button kind="secondary" label={maybeWords.revisit.early} onPress={onLook} />
        ) : leaving ? (
          <>
            <Button kind="secondary" label={letGo.left} onPress={() => answer("left")} />
            <Button kind="secondary" label={letGo.kept} onPress={() => answer("kept")} />
          </>
        ) : undefined
      }
    >
      {open ? (
        <>
          <BoxLabel label={box.label} revisitOn={box.revisitOn} />
          {box.where ? <T>{maybeWords.revisit.where(box.where)}</T> : null}
        </>
      ) : (
        <>
          <Spot name={leaving ? "bundle" : "box"} size={132} trim />
          {answered ? (
            <View accessibilityLiveRegion="polite" style={styles.said}>
              <T>{answered.said}</T>
              <Button kind="quiet" label={todayWords.undo} onPress={undo} />
            </View>
          ) : null}
          <T as="heading">
            {leaving ? maybeWords.leavingTitle : maybeWords.outcome[box.outcome ?? "letGo"]}
          </T>
          <T>{body}</T>
          {leaves ? <T>{leaves}</T> : null}
          {box.note ? <Written>{box.note}</Written> : null}
        </>
      )}
      <View style={styles.actions}>
        {open ? (
          <Button kind="quiet" label={maybeWords.change} onPress={onChange} style={styles.action} />
        ) : null}
        <Button
          kind="quiet"
          label={maybeWords.remove}
          onPress={() => setAsking(true)}
          style={styles.action}
        />
      </View>
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={confirmRemove.title}
        body={confirmRemove.body}
        confirmLabel={confirmRemove.yes}
        cancelLabel={confirmRemove.no}
        danger
        onConfirm={() => {
          setAsking(false);
          const data = store.getData();
          void commit([
            ...deleteMaybeBox(data, box.id),
            ...dropDraft(data, `words:maybe:${box.id}`),
            ...keepMaybeLook(data, box.id, null, now()),
          ]);
          onRemoved();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  said: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.s },
  actions: { alignItems: "flex-start" },
  action: { paddingHorizontal: 0 },
});
