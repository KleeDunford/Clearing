import { kitWords } from "@clearing/content/kit";
import { reflect } from "@clearing/content/reflect";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { StyleSheet } from "react-native";
import { AddPills, Button, Group, List, say, useReveal } from "@/components";
import { onLine } from "@/screens/history/facts";
import { ThingForm } from "./thing-form";
import { TakenOff, ThingLine } from "./thing-line";

export interface ThingsProps<Thing extends { id: string; what: string }, Way extends string> {
  things: readonly Thing[];
  onChange: (things: Thing[]) => void;
  words: { add: string; how: string; what: { label: string; placeholder: string } };
  /** The ways a thing comes in or goes out. Tapping one is all it takes to write something down. */
  ways: Record<Way, string>;
  /** Null while nobody has said. */
  wayOf: (thing: Thing) => Way | null;
  withWay: (thing: Thing, way: Way | null) => Thing;
  make: (way: Way) => Thing;
  /** A way that nothing more is asked about: what somebody else did. The line can still be named. */
  noMore?: Way;
  /** What a line is called, when that is more than its own words. */
  nameOf?: (thing: Thing) => string;
  /** Where a line came from, when the app filled it in. */
  source: (thing: Thing) => string | null;
  /** Said of a line in place of its way and where it came from, which nobody is asked about then. */
  known?: (thing: Thing) => string | null;
  /** Things the app can name, to add with one press. They stand before the ways. */
  offers?: readonly Extra[];
  /** One more thing to add, that nothing more is asked about. It stands after them. */
  also?: Extra;
  /** Lines of another kind, under these. */
  more?: readonly ReactElement[];
  /** Over the place to add something. */
  above?: ReactNode;
}
interface Extra {
  key: string;
  label: string;
  onAdd: () => void;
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
  noMore,
  nameOf = (thing) => thing.what.trim(),
  source,
  known = () => null,
  offers = [],
  also,
  more = [],
  above,
}: ThingsProps<Thing, Way>) {
  const [openId, setOpenId] = useState<string | null>(null);
  /** The last line taken off, kept where it was in case the finger slipped. */
  const [taken, setTaken] = useState<{ thing: Thing; at: number } | null>(null);
  const isOpen = things.some((t) => t.id === openId);
  const form = useReveal(isOpen);
  const options = (Object.keys(ways) as Way[]).map((value) => ({ value, label: ways[value] }));

  const waySaid = (thing: Thing) => {
    const way = wayOf(thing);
    return way && ways[way];
  };
  const change = (thing: Thing) => onChange(things.map((t) => (t.id === thing.id ? thing : t)));
  const add = (way: Way) => {
    const thing = make(way);
    onChange([...things, thing]);
    if (way === noMore) say(kitWords.added(ways[way]));
    else setOpenId(thing.id);
  };
  const remove = (thing: Thing) => {
    const said = thing.what.trim() || source(thing);
    setTaken(said ? { thing, at: things.indexOf(thing) } : null);
    onChange(things.filter((t) => t !== thing));
  };

  const rows = things.map((thing) =>
    thing.id === openId ? (
      <ThingForm
        ref={form}
        key={thing.id}
        words={words}
        what={thing.what}
        onWhat={(what) => change({ ...thing, what })}
        ways={options}
        way={wayOf(thing)}
        askWay={!known(thing) && (!noMore || wayOf(thing) !== noMore)}
        onWay={(way) => change(withWay(thing, way))}
        onDone={() => setOpenId(null)}
        onRemove={() => remove(thing)}
      />
    ) : (
      <ThingLine
        key={thing.id}
        what={onLine(nameOf(thing))}
        how={known(thing) ?? [waySaid(thing), source(thing)].filter(Boolean).join(", ")}
        onOpen={() => setOpenId(thing.id)}
        onRemove={() => remove(thing)}
      />
    ),
  );
  if (taken) {
    const { thing, at } = taken;
    const putBack = () => {
      onChange([...things.slice(0, at), thing, ...things.slice(at)]);
      setTaken(null);
    };
    const what = onLine(nameOf(thing));
    rows.splice(at, 0, <TakenOff key={`off-${thing.id}`} what={what} onPutBack={putBack} />);
  }

  const extra = also ? [...offers, also] : offers;
  const pills = [
    ...offers.map(({ key, label }) => ({ value: key, label })),
    ...options,
    ...(also ? [{ value: also.key, label: also.label }] : []),
  ];

  return (
    <>
      {rows.length + more.length > 0 && (
        <List>
          {rows}
          {more}
        </List>
      )}
      {above}
      {isOpen ? (
        <Button
          kind="quiet"
          icon="plus"
          label={reflect.addAnother}
          onPress={() => setOpenId(null)}
          style={styles.another}
        />
      ) : (
        <Group label={words.add}>
          <AddPills<string>
            label={words.add}
            options={pills}
            onAdd={(value) => {
              const one = extra.find(({ key }) => key === value);
              if (one) one.onAdd();
              else add(value as Way);
            }}
          />
        </Group>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  another: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
