import type { SortOther, SortPlan } from "@clearing/core";
import { leavingWords, sortWords } from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Groups, Line, Lines, Sheet } from "@/components";
import { ShowCurrent } from "@/components/current";
import { useToday } from "@/data";
import { WayOutFields } from "./way-out";

const words = sortWords.plan;

/**
 * Some of the pile goes back to the store and the rest is donated. Each part that goes another way is
 * a line, and one more is a line and a choice. What they have said of it so far is kept in the draft
 * of the sort, like everything else on the page.
 */
export function OtherWays({
  plan,
  others,
  adding,
  onChange,
}: {
  plan: SortPlan;
  others: readonly SortOther[];
  /** One more, while they are saying it. */
  adding: SortOther | null;
  onChange: (change: { others?: SortOther[]; adding?: SortOther | null }) => void;
}) {
  const today = useToday();
  const [open, setOpen] = useState(false);
  /** Which one is in the panel. A new one is one past the last, and stays "new" while that closes. */
  const [{ at, isNew }, setIt] = useState({ at: others.length, isNew: true });
  const part = others[at] ?? adding ?? { what: "", way: null, when: plan.when };
  const look = (n: number) => {
    setIt({ at: n, isNew: n >= others.length });
    setOpen(true);
  };
  const say = (next: SortOther) =>
    onChange(isNew ? { adding: next } : { others: others.map((it, n) => (n === at ? next : it)) });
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
                onPress={() => look(n)}
              />
            );
          })}
        </Lines>
      ) : null}
      <Button
        kind="quiet"
        icon="plus"
        label={words.other.open}
        onPress={() => look(others.length)}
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
                setOpen(false);
                if (isNew) onChange({ others: [...others, part], adding: null });
              }}
            />
            {isNew ? null : (
              <Button
                kind="quiet"
                label={words.other.remove}
                onPress={() => {
                  setOpen(false);
                  onChange({ others: others.filter((_, n) => n !== at) });
                }}
              />
            )}
          </>
        }
      >
        {/* It opens on its first question, also when a way is chosen further down. */}
        <ShowCurrent value={null}>
          <Groups>
            <Field
              label={words.other.whatLabel}
              placeholder={words.other.whatPlaceholder}
              value={part.what}
              onChangeText={(what) => say({ ...part, what })}
              returnKeyType="done"
              maxLength={60}
            />
            <WayOutFields plan={part} onChange={(next) => say({ ...next, what: part.what })} />
          </Groups>
        </ShowCurrent>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({ add: { alignSelf: "flex-start", paddingHorizontal: 0 } });
