import { deleteMaybeBox, dropDraft, isOpenBox, keepMaybeLook } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeFinish, maybeWords } from "@clearing/content/maybe";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Screen, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { BoxLabel } from "./box-fields";

/** A box whose day hasn't come, or one that has been decided. Nothing is asked here. */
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
  return (
    <Screen
      back
      backTo="/maybe"
      title={open ? maybeWords.waitingTitle : box.label || maybeWords.noName}
      footer={
        open ? (
          <Button kind="secondary" label={maybeWords.revisit.early} onPress={onLook} />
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
          <Spot name="box" size={132} trim />
          <T as="heading">{maybeWords.outcome[box.outcome ?? "letGo"]}</T>
          <T>{maybeFinish(box).body}</T>
          {box.note ? <Written>{box.note}</Written> : null}
        </>
      )}
      <View style={styles.actions}>
        {open ? (
          <Button
            kind="quiet"
            icon="edit-2"
            label={maybeWords.change}
            onPress={onChange}
            style={styles.action}
          />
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
  actions: { alignItems: "flex-start" },
  action: { paddingHorizontal: 0 },
});
