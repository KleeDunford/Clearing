import { deleteMaybeBox, dropDraft, isOpenBox, keepMaybeLook, stillLeaving } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeFinish, maybeWords } from "@clearing/content/maybe";
import { today as todayWords } from "@clearing/content/today";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Screen, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData, useToday } from "@/data";
import { LeavingAnswers } from "@/screens/sort/leaving-answers";
import type { LeavingSaid } from "@/screens/sort/leaving-answers";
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
  const leaving = stillLeaving(useData()).find(
    ({ from, id }) => from === "maybeBox" && id === box.id,
  );
  const [answered, setAnswered] = useState<LeavingSaid | null>(null);
  const answer = (said: LeavingSaid) => {
    setAnswered(said);
    void commit(said.rule(store.getData(), now()));
  };
  const undo = () => {
    if (answered) void commit(answered.undo(store.getData(), now()));
    setAnswered(null);
  };
  const { lines } = maybeFinish(box, today);
  const { letGoPlan: plan } = box;
  return (
    <Screen
      back
      backTo="/maybe"
      title={open ? maybeWords.waitingTitle : box.label || maybeWords.noName}
      footer={
        open ? (
          <Button kind="secondary" label={maybeWords.revisit.early} onPress={onLook} />
        ) : leaving ? (
          <LeavingAnswers it={leaving} onAnswer={answer} />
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
              <Button kind="quiet" label={todayWords.undo} onPress={undo} style={styles.action} />
            </View>
          ) : null}
          <T as="heading">
            {leaving
              ? maybeWords.leavingTitle
              : box.tookOut && box.outcome === "letGo"
                ? maybeWords.keptAndGone
                : maybeWords.outcome[box.outcome ?? "letGo"]}
          </T>
          {lines.map((line) => (
            <T key={line}>{line}</T>
          ))}
          {/* Once its day has gone by. */}
          {plan && !plan.done && plan.when < today ? <T>{maybeWords.leaves(plan, today)}</T> : null}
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
  said: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.l },
  actions: { alignItems: "flex-start" },
  action: { paddingHorizontal: 0 },
});
