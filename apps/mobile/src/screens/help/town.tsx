import { helpScreen } from "@clearing/content/help";
import type { HelpAction } from "@clearing/content/help";
import { dialable, saveTheirTown, theirTown } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Groups, LeftHere, say, Section, T } from "@/components";
import { store, useData, useDraft } from "@/data";
import { now } from "@/services/clock";
import { gap, space } from "@/theme";
import { Actions } from "./actions";

const words = helpScreen.town;

/** A number they typed, as a button to call it. However it was typed, it is shown the usual way. */
function callTo(typed: string): HelpAction | null {
  const number = dialable(typed);
  if (!number) return null;
  const groups = /^(?:\+?1)?(\d{3})(\d{3})(\d{4})$/.exec(number)?.slice(1) ?? [number];
  return {
    kind: "call",
    label: helpScreen.notThere.call(groups.join("-")),
    spoken: helpScreen.notThere.call(groups.map((part) => [...part].join(" ")).join(", ")),
    href: `tel:${number}`,
  };
}

/** The numbers for the place where the other person lives: to write down now, and to call then. */
export function Town() {
  const saved = theirTown(useData());
  const [changing, setChanging] = useState(!saved.police && !saved.fire);
  if (changing) return <Write start={saved} onDone={() => setChanging(false)} />;
  const lines = [
    { name: words.police, call: callTo(saved.police) },
    { name: words.fire, call: callTo(saved.fire) },
  ];
  return (
    <View style={styles.town}>
      <Section title={words.title}>
        {lines.map(({ name, call }) =>
          call ? (
            <View key={name} style={styles.line}>
              <T>{name}</T>
              <Actions actions={[call]} />
            </View>
          ) : null,
        )}
        <Button kind="quiet" label={words.change} onPress={() => setChanging(true)} />
      </Section>
    </View>
  );
}

function Write({ start, onDone }: { start: { police: string; fire: string }; onDone: () => void }) {
  const [town, setTown, draft] = useDraft("help:town", start);
  const [pressed, setPressed] = useState(false);
  const short = (typed: string) => !!typed.trim() && !dialable(typed);
  const error = (typed: string) => (pressed && short(typed) ? words.short : undefined);
  const empty = !town.police.trim() && !town.fire.trim();
  const save = () => {
    setPressed(true);
    if (short(town.police) || short(town.fire)) return;
    void draft.save(saveTheirTown(store.getData(), town, now()));
    if (!empty) say(words.saved);
    onDone();
  };
  const typing = { keyboardType: "phone-pad", placeholder: words.placeholder } as const;
  return (
    <View style={styles.town}>
      <LeftHere draft={draft} />
      <Groups>
        <Field
          {...typing}
          label={words.police}
          value={town.police}
          error={error(town.police)}
          onChangeText={(police) => setTown({ ...town, police })}
        />
        <Field
          {...typing}
          label={words.fire}
          help={words.fireNote}
          value={town.fire}
          error={error(town.fire)}
          onChangeText={(fire) => setTown({ ...town, fire })}
        />
        <Button label={words.save} onPress={save} />
      </Groups>
    </View>
  );
}

/** On the card about danger: 911 rings where they are, and the other person may be somewhere else. */
export function NotThere() {
  const router = useRouter();
  const call = callTo(theirTown(useData()).police);
  const { text, save } = helpScreen.notThere;
  return (
    <View style={styles.notThere}>
      <T>{text}</T>
      {call ? (
        <Actions actions={[call]} />
      ) : (
        <Button
          kind="secondary"
          label={save}
          onPress={() => router.push({ pathname: "/help", params: { need: "far" } })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  town: { marginTop: gap.group - space.l, gap: space.l },
  line: { gap: space.s },
  notThere: { gap: space.s, marginTop: space.s },
});
