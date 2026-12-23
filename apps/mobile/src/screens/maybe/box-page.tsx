import { deleteMaybeBox } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeFinish, maybeWords } from "@clearing/content/maybe";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store } from "@/data";
import { Written } from "@/screens/notebook/entries";
import { BoxLabel } from "./box-fields";

export const isOpen = (box: MaybeBox) => box.outcome === null || box.outcome === "waitMore";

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
  const found = maybeFinish(box);
  const { confirmRemove } = maybeWords;
  return (
    <Screen
      back
      backTo="/maybe"
      title={isOpen(box) ? maybeWords.waitingTitle : found.title}
      footer={
        isOpen(box) ? (
          <Button kind="secondary" label={maybeWords.revisit.early} onPress={onLook} />
        ) : undefined
      }
    >
      {isOpen(box) ? (
        <>
          <BoxLabel label={box.label} revisitOn={box.revisitOn} />
          {box.where ? <T>{maybeWords.revisit.where(box.where)}</T> : null}
        </>
      ) : (
        <>
          <Spot name="box" size={120} />
          <T as="heading">{box.label || maybeWords.noName}</T>
          <T>{found.body}</T>
          {box.note ? <Written>{box.note}</Written> : null}
        </>
      )}
      <View style={styles.actions}>
        {isOpen(box) ? (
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
          void commit(deleteMaybeBox(store.getData(), box.id));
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
