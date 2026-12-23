import { photoWords } from "@clearing/content/notebook";
import type { Id } from "@clearing/core";
import { useState } from "react";
import { Image, Platform, StyleSheet, View } from "react-native";
import { addPhoto, deletePhoto, usePhoto } from "@/services/photos";
import { radius, space, useTheme } from "@/theme";
import { Button } from "./button";
import { Notice } from "./notice";
import { T } from "./text";

/** A photo the person added. Says so in words when it isn't on this device (after a restore). */
export function Photo({
  id,
  item,
  height = 220,
  whole,
}: {
  id: Id;
  item: string;
  height?: number;
  /** All of it, with room at the sides. Otherwise it fills its place and the edges are cut off. */
  whole?: boolean;
}) {
  const { color } = useTheme();
  const uri = usePhoto(id);
  if (!uri)
    return (
      <View style={[styles.missing, { backgroundColor: color.wash }]}>
        <T as="small" tone="inkSoft" center>
          {photoWords.missing}
        </T>
      </View>
    );
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={photoWords.label(item)}
      resizeMode={whole ? "contain" : "cover"}
      style={[styles.photo, { height, backgroundColor: color.wash }]}
    />
  );
}

/**
 * Adds, shows and removes one photo. The camera is asked about only when "Take a photo" is pressed.
 * `savedId` is the photo already in a saved record: removing or replacing it here leaves the file
 * alone, because the change isn't saved yet. The screen deletes that file once it commits.
 */
export function PhotoField({
  id,
  item,
  onChange,
  savedId = null,
  onBusy,
}: {
  id: Id | null;
  item: string;
  onChange: (id: Id | null) => void;
  savedId?: Id | null;
  /** True while a photo is on its way in, which can take a few seconds. Saving then would miss it. */
  onBusy?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"full" | "unreadable" | null>(null);
  const [openSettings, setOpenSettings] = useState<(() => Promise<void>) | null>(null);

  const drop = () => {
    if (id && id !== savedId) deletePhoto(id);
  };
  const add = async (from: "camera" | "library") => {
    setBusy(true);
    onBusy?.(true);
    setProblem(null);
    setOpenSettings(null);
    const result = await addPhoto(from);
    setBusy(false);
    onBusy?.(false);
    if (result.status === "added") {
      drop();
      onChange(result.id);
    } else if (result.status === "denied") setOpenSettings(() => result.openSettings);
    else if (result.status === "failed") setProblem(result.reason);
  };

  return (
    <View style={styles.wrap}>
      {id ? (
        <>
          <Photo id={id} item={item} height={260} whole />
          <Button
            kind="quiet"
            icon="x"
            label={photoWords.remove}
            onPress={() => {
              drop();
              onChange(null);
            }}
          />
        </>
      ) : (
        <View style={styles.buttons}>
          <Button
            kind="secondary"
            icon="camera"
            label={photoWords.take}
            onPress={() => void add("camera")}
            disabled={busy}
          />
          <Button
            kind="secondary"
            icon="image"
            label={photoWords.choose}
            onPress={() => void add("library")}
            disabled={busy}
          />
        </View>
      )}
      <T as="small" tone="inkSoft">
        {photoWords.note}
      </T>
      {openSettings ? (
        <Notice>
          <T>{photoWords.denied}</T>
          {Platform.OS !== "web" && (
            <Button
              kind="quiet"
              label={photoWords.openSettings}
              onPress={() => void openSettings()}
            />
          )}
        </Notice>
      ) : null}
      {problem ? <Notice kind="problem">{photoWords[problem]}</Notice> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m },
  buttons: { gap: space.s },
  photo: { width: "100%", borderRadius: radius.card },
  missing: {
    minHeight: 96,
    borderRadius: radius.card,
    alignItems: "center",
    justifyContent: "center",
    padding: space.l,
  },
});
