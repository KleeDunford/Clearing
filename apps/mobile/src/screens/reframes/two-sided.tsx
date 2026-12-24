import { twoSidesWords as words } from "@clearing/content/reframes";
import { addMemory, makeId } from "@clearing/core";
import type { Side } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Field, LeftHere, Screen, T, useSay } from "@/components";
import { store, useDraft } from "@/data";
import { now } from "@/services/clock";
import { gap } from "@/theme";

const SIDES: readonly Side[] = ["keep", "letGo"];
const BLANK: Record<Side, string> = { keep: "", letGo: "" };
/** Room for the two pages to lie next to each other. */
const WIDE = 600;

/**
 * Keep it or let it go: two lined pages, treated the same. Nothing here counts or compares them.
 * What they write is kept on this device as they write it, and goes in the notebook if they like.
 */
export function TwoSided({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [sides, setSides, draft] = useDraft("reframes:sides", BLANK);
  const [id] = useState(() => makeId(now(), randomUUID()));
  /** As it went into the notebook. What they change after that can be put there again. */
  const [kept, setKept] = useState("");
  const wide = useWindowDimensions().width >= WIDE;
  const text = words.kept(sides.keep.trim(), sides.letGo.trim());
  const isKept = kept !== "" && kept === text;
  useSay(isKept ? words.saved : null);
  const save = () => {
    void draft.save(addMemory(store.getData(), { id, item: words.title, sentence: text }, now()));
    setKept(text);
  };
  return (
    <Screen
      title={words.title}
      lede={words.help}
      back={onBack}
      sheet
      footer={
        <>
          {isKept ? null : (
            <Button label={words.save} needs={!text && words.missing} onPress={save} />
          )}
          <Button kind={isKept ? "primary" : "quiet"} label={words.done} onPress={onDone} />
        </>
      }
    >
      <LeftHere draft={draft} />
      <View style={wide ? styles.wide : styles.narrow}>
        {SIDES.map((side) => (
          <View key={side} style={wide && styles.half}>
            <Field
              multiline
              label={words.sides[side].label}
              placeholder={words.sides[side].placeholder}
              value={sides[side]}
              onChangeText={(written) => setSides((both) => ({ ...both, [side]: written }))}
              maxLength={300}
            />
          </View>
        ))}
      </View>
      {isKept ? <T tone="brand">{words.saved}</T> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  narrow: { gap: gap.group },
  wide: { flexDirection: "row", gap: gap.group },
  half: { flex: 1 },
});
