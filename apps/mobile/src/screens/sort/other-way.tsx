import type { SortOther, SortPlan } from "@clearing/core";
import { leavingWords, sortWords } from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Groups, Line, Lines, Sheet } from "@/components";
import { useToday } from "@/data";
import { WayOutFields } from "./way-out";

const words = sortWords.plan;

/**
 * Some of the pile goes back to the store and the rest is donated. Each part that goes another way is
 * a line, and one more is a line and a choice.
 */
export function OtherWays({
  plan,
  others,
  onChange,
}: {
  plan: SortPlan;
  others: readonly SortOther[];
  onChange: (others: SortOther[]) => void;
}) {
  const today = useToday();
  const [open, setOpen] = useState(false);
  /** The one in the panel. One that isn't on the list yet is the last. It stays while that closes. */
  const [{ at, part }, setIt] = useState<{ at: number; part: SortOther }>({
    at: others.length,
    part: { ...plan, what: "" },
  });
  const isNew = at === others.length;
  const look = (n: number, it: SortOther) => {
    setIt({ at: n, part: it });
    setOpen(true);
  };
  return (
    <View>
      {others.length ? (
        <Lines label={words.other.open}>
          {others.map((it, n) => {
            const what = it.what.trim() || words.other.some;
            return (
              <Line
                key={n}
                title={what}
                heard={words.other.change(what)}
                detail={leavingWords.line(it, today)}
                onPress={() => look(n, it)}
              />
            );
          })}
        </Lines>
      ) : null}
      <Button
        kind="quiet"
        icon="plus"
        label={words.other.open}
        onPress={() => look(others.length, { what: "", way: null, when: plan.when })}
        style={styles.add}
      />
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={words.other.title}
        buttons={
          <>
            <Button
              label={isNew ? words.other.save : words.other.saveChange}
              needs={!part.way && words.missing}
              onPress={() => {
                onChange([...others.slice(0, at), part, ...others.slice(at + 1)]);
                setOpen(false);
              }}
            />
            {isNew ? null : (
              <Button
                kind="quiet"
                label={words.other.remove}
                onPress={() => {
                  onChange(others.filter((_, n) => n !== at));
                  setOpen(false);
                }}
              />
            )}
          </>
        }
      >
        <Groups>
          <Field
            label={words.other.whatLabel}
            placeholder={words.other.whatPlaceholder}
            value={part.what}
            onChangeText={(what) => setIt({ at, part: { ...part, what } })}
            returnKeyType="done"
            maxLength={60}
          />
          <WayOutFields
            plan={part}
            onChange={(next) => setIt({ at, part: { ...next, what: part.what } })}
          />
        </Groups>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({ add: { alignSelf: "flex-start", paddingHorizontal: 0 } });
