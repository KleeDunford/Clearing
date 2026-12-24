import { help, helpScreen } from "@clearing/content/help";
import type { HelpAction } from "@clearing/content/help";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T, useSay } from "@/components";
import type { IconName } from "@/components";
import { space } from "@/theme";
import { ByHand } from "./by-hand";
import { canCall, openAction, plainly } from "./device";

const icons: Record<HelpAction["kind"], IconName> = {
  call: "phone",
  text: "message-square",
  web: "external-link",
};

/** Keeps a phone number on one line: an invisible joiner either side of each hyphen. */
export const unbroken = (label: string) => label.replaceAll("-", "\u2060-\u2060");

/**
 * The ways to reach someone. Every button asks nothing first. Where the device can't call, or a
 * button didn't work, the number or address itself is there to use on any phone.
 */
export function Actions({
  actions,
  urgent,
  lead,
}: {
  actions: HelpAction[];
  urgent?: boolean;
  /** The first of them is the main button of its page. */
  lead?: boolean;
}) {
  const [failed, setFailed] = useState<HelpAction | null>(null);
  useSay(failed && help.cantOpen, "now");
  const byHand = actions.filter((a) => a.kind !== "web" && !canCall());
  const buttons = actions.filter((a) => !byHand.includes(a));
  const press = async (action: HelpAction) => setFailed((await openAction(action)) ? null : action);
  return (
    <View style={styles.wrap}>
      {byHand.length > 0 && (
        <View>
          {byHand
            // "Call 988" and "Text 988" are one number: one line, and one thing to copy.
            .filter((a, i) => !byHand.slice(0, i).some((b) => plainly(b) === plainly(a)))
            .map((a) => (
              <ByHand
                key={a.href}
                action={a}
                both={byHand.some((b) => b !== a && plainly(b) === plainly(a))}
              />
            ))}
        </View>
      )}
      {buttons.length > 0 && (
        <View style={styles.buttons}>
          {buttons.map((a, i) => (
            <Button
              key={a.href}
              label={unbroken(a.label)}
              spoken={a.spoken ?? a.label}
              hint={a.kind === "web" ? helpScreen.opensOutside : undefined}
              icon={icons[a.kind]}
              kind={
                (urgent && a.kind === "call") || (lead && !i)
                  ? "primary"
                  : a.kind === "web" && i > 0
                    ? "quiet"
                    : "secondary"
              }
              onPress={() => press(a)}
              style={styles.button}
            />
          ))}
        </View>
      )}
      {failed && (
        <View>
          <T>{help.cantOpen}</T>
          <ByHand action={failed} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
  /** Side by side when both fit, one under the other when they don't. */
  button: { flexGrow: 1, maxWidth: "100%", paddingHorizontal: space.l },
});
