import { reflect } from "@clearing/content/reflect";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chips, Field, Icon, T, Tap } from "@/components";
import { Enter } from "@/components/motion";
import { radius, space, useTheme } from "@/theme";

export interface ThingsProps<Thing extends { id: string; what: string }, Way extends string> {
  things: readonly Thing[];
  onChange: (things: Thing[]) => void;
  words: {
    add: string;
    how: string;
    what: { label: string; help: string; placeholder: string };
  };
  /** The ways a thing comes in or goes out. Tapping one is all it takes to write something down. */
  ways: Record<Way, string>;
  wayOf: (thing: Thing) => Way;
  withWay: (thing: Thing, way: Way) => Thing;
  make: (way: Way) => Thing;
  /** Where a line came from, when the app filled it in. */
  source: (thing: Thing) => string | null;
  /** A question the app still has about a line. */
  note?: (thing: Thing) => string | null;
}

/** What came in, or what went out: lines in a notebook, and one place under them to write. */
export function Things<Thing extends { id: string; what: string }, Way extends string>({
  things,
  onChange,
  words,
  ways,
  wayOf,
  withWay,
  make,
  source,
  note,
}: ThingsProps<Thing, Way>) {
  const { color } = useTheme();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = things.find((t) => t.id === openId);
  const change = (thing: Thing) => onChange(things.map((t) => (t.id === thing.id ? thing : t)));
  const remove = (id: string) => onChange(things.filter((t) => t.id !== id));

  const pick = (way?: Way) => {
    if (way && open) change(withWay(open, way));
    else if (way) {
      const thing = make(way);
      onChange([...things, thing]);
      setOpenId(thing.id);
    }
    // Tapping the same one again takes back a slip of the finger, but never words.
    else if (open && !open.what.trim()) remove(open.id);
  };

  return (
    <>
      {things.some((t) => t !== open) && (
        <View>
          {things.map((thing) => {
            if (thing === open) return null;
            const what = thing.what.trim() || reflect.unnamed;
            const how = [ways[wayOf(thing)], source(thing)].filter(Boolean).join(", ");
            const more = note?.(thing);
            return (
              <View key={thing.id} style={[styles.line, { borderBottomColor: color.line }]}>
                <Tap
                  onPress={() => setOpenId(thing.id)}
                  accessibilityLabel={[what, how, more].filter(Boolean).join(". ")}
                  accessibilityHint={reflect.changeItem}
                  style={styles.words}
                >
                  <T as="strong">{what}</T>
                  <T as="small" tone="inkSoft">
                    {how}
                  </T>
                  {more ? (
                    <T as="small" tone="gold" style={styles.note}>
                      {more}
                    </T>
                  ) : null}
                </Tap>
                <Remove what={what} onPress={() => remove(thing.id)} />
              </View>
            );
          })}
        </View>
      )}
      <View style={styles.desk}>
        <T as="label">{open ? words.how : words.add}</T>
        <Chips
          single
          label={open ? words.how : words.add}
          options={(Object.keys(ways) as Way[]).map((value) => ({ value, label: ways[value] }))}
          value={open ? [wayOf(open)] : []}
          onChange={([way]) => pick(way)}
        />
        {open && (
          <Enter style={styles.naming}>
            <Field
              key={open.id}
              {...words.what}
              value={open.what}
              onChangeText={(what) => change({ ...open, what })}
              autoFocus
              maxLength={120}
              returnKeyType="done"
              onSubmitEditing={() => setOpenId(null)}
            />
            <View style={styles.after}>
              <Button
                kind="quiet"
                icon="plus"
                label={reflect.addAnother}
                onPress={() => setOpenId(null)}
                style={styles.another}
              />
              <Remove what={open.what.trim()} onPress={() => remove(open.id)} />
            </View>
          </Enter>
        )}
      </View>
    </>
  );
}

function Remove({ what, onPress }: { what: string; onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Tap onPress={onPress} accessibilityLabel={reflect.removeItem(what)} style={styles.remove}>
      <Icon name="x" color={color.inkSoft} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1 },
  words: { flex: 1, justifyContent: "center", paddingVertical: space.m },
  note: { marginTop: space.xs },
  remove: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  desk: { gap: space.m },
  naming: { gap: space.xs, marginTop: space.xs },
  after: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  another: { paddingHorizontal: 0 },
});
