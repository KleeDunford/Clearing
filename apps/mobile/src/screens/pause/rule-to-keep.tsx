import { pauseWords } from "@clearing/content/pause";
import { addOwnWords, makeId, markRuleOffered, ruleToOffer } from "@clearing/core";
import type { Id, RuleOffer } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T, Taped, useSay, Written } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { gap, space } from "@/theme";

const words = pauseWords.ruleOffer;

/**
 * After the second time online or at night, the one rule that fits it: one press, and once ever.
 * The place can still be named on this same page, so it is looked for until there is one.
 */
export function RuleToKeep({ pauseId }: { pauseId: Id }) {
  const found = ruleToOffer(useData(), pauseId);
  const [offer, setOffer] = useState<RuleOffer | null>(null);
  const [saved, setSaved] = useState(false);
  useSay(saved ? words.said : null);
  if (found && !offer) setOffer(found);
  useEffect(() => {
    if (offer) void commit(markRuleOffered(store.getData(), offer, now()));
  }, [offer]);
  if (!offer) return null;
  const text = words.rules[offer];
  const keep = () => {
    const at = now();
    const id = makeId(at, randomUUID());
    void commit(addOwnWords(store.getData(), { id, kind: "rule", text }, at));
    setSaved(true);
  };
  return (
    <View style={styles.offer}>
      {saved ? null : <T tone="inkSoft">{words.label}</T>}
      <Taped tape={false} tilt={-0.6} style={styles.paper}>
        <Written>{`“${text}”`}</Written>
      </Taped>
      {saved ? (
        <T>{words.said}</T>
      ) : (
        <Button kind="secondary" label={words.save} onPress={keep} style={styles.button} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { gap: gap.under, marginTop: space.l },
  paper: { padding: space.l },
  button: { alignSelf: "flex-start" },
});
