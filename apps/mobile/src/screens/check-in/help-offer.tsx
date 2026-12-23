import { checkInWords } from "@clearing/content/check-in";
import { checkInWorry } from "@clearing/core";
import type { Data } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { Button, Notice, T } from "@/components";
import { space } from "@/theme";

/** Shown when the latest check says it is hard now, or clearly harder than before. */
export function HelpOffer({ data }: { data: Data }) {
  const router = useRouter();
  const reasons = checkInWorry(data);
  if (!reasons.length) return null;
  const { title, button, ...lines } = checkInWords.help;
  return (
    <Notice kind="help" title={title}>
      {reasons.map((reason) => (
        <T key={reason}>{lines[reason]}</T>
      ))}
      <Button
        kind="secondary"
        label={button}
        onPress={() => router.push("/help")}
        style={styles.button}
      />
    </Notice>
  );
}

const styles = StyleSheet.create({ button: { marginTop: space.s } });
