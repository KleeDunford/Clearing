import { onramp } from "@clearing/content/onramp";
import type { Rating10 } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { Glass } from "@/components/art/glass";
import { Enter } from "@/components/motion";
import { space } from "@/theme";

/** The guess and how it felt, as two glasses of water. Fuller is more uncomfortable, that's all. */
export function Jars({ guess, end }: { guess: Rating10; end: Rating10 }) {
  const words = onramp.tryResult;
  return (
    <View style={styles.pair}>
      <Enter style={styles.one}>
        <Jar level={guess} label={words.guess} seed={3} />
      </Enter>
      <Enter index={4} style={styles.one}>
        <Jar level={end} label={words.end} seed={8} />
      </Enter>
    </View>
  );
}

function Jar({ level, label, seed }: { level: Rating10; label: string; seed: number }) {
  return (
    <>
      <Glass level={level} height={150} seed={seed} />
      <T as="label" tone="inkSoft" center style={styles.label}>
        {label}
      </T>
      <T as="number" center>
        {level}
      </T>
    </>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: "row", justifyContent: "center", gap: space.l },
  one: { flex: 1, maxWidth: 170, alignItems: "center" },
  label: { marginTop: space.s },
});
