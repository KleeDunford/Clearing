import { unsavedWords } from "@clearing/content/notebook";
import { Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { BackHandler, Platform } from "react-native";
import { Button, Confirm, Screen, T } from "@/components";

/**
 * One page to fill in: a memory, a rule, a Maybe box. Save stays at the bottom, and every way back
 * asks first when something they wrote would be lost.
 */
export function FormPage({
  title,
  help,
  saveLabel,
  missing,
  changed,
  busy,
  onSave,
  onLeave,
  children,
}: {
  title: string;
  help?: string;
  saveLabel: string;
  /** What to say when Save is pressed too early. Null when it can be saved. */
  missing?: string | null;
  changed: boolean;
  /** Something is still on its way in, such as a photo. Save waits for it. */
  busy?: boolean;
  onSave: () => void;
  onLeave: () => void;
  children: ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  const [tooEarly, setTooEarly] = useState(false);
  const saved = useRef(false);
  /** Once: a second tap would save a second one. */
  const save = () => {
    if (saved.current) return;
    saved.current = true;
    onSave();
  };
  const back = () => (changed ? setAsking(true) : onLeave());

  useEffect(() => {
    if (!changed || Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setAsking(true);
      return true;
    });
    return () => sub.remove();
  }, [changed]);

  return (
    <Screen
      title={title}
      lede={help}
      back={back}
      footer={
        <>
          {tooEarly && missing ? (
            <T center accessibilityLiveRegion="polite">
              {missing}
            </T>
          ) : null}
          <Button
            label={saveLabel}
            busy={busy}
            onPress={() => (missing ? setTooEarly(true) : save())}
          />
        </>
      }
    >
      <Stack.Screen options={{ gestureEnabled: !changed }} />
      {children}
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={unsavedWords.title}
        body={unsavedWords.body}
        confirmLabel={unsavedWords.leave}
        cancelLabel={unsavedWords.stay}
        danger
        onConfirm={() => {
          setAsking(false);
          onLeave();
        }}
      />
    </Screen>
  );
}
