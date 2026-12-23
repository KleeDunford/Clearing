import {
  addDays,
  applyChanges,
  keepMaybeLook,
  maybeRevisitDate,
  put,
  revisitMaybeBox,
} from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeFinish, maybeWords, neededLabels, nextLabels } from "@clearing/content/maybe";
import { toOptions } from "@clearing/content/pause";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Field, Flow, Group, Groups, T } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { commit, store, useToday } from "@/data";
import { LeaveSheet } from "@/screens/sort/leave-sheet";
import { now } from "@/services/clock";
import { size, space } from "@/theme";
import { BoxLabel } from "./box-fields";
import { DateChoice } from "./date-choice";
import { useKeptLook } from "./kept-look";

const words = maybeWords.revisit;

/**
 * The day a box comes up. First what they already know without opening it, then what happens to it.
 * The box itself changes only when they save, and what they have said so far is kept until then.
 * From the end they can go back and answer differently: the new answer replaces the old one.
 */
export function Look({
  box,
  onChange,
  onBack,
  onLeave,
}: {
  box: MaybeBox;
  onChange: () => void;
  /** To the box's own page, when they came from there. */
  onBack: () => void;
  onLeave: () => void;
}) {
  const today = useToday();
  const [unanswered] = useState(box);
  const { look, edit, stopKeeping, hasChanged } = useKeptLook(box, today);
  const [saved, setSaved] = useState(false);
  const [ended, setEnded] = useState(false);
  const [closing, setClosing] = useState(false);
  const { needed, next, until, note } = look;

  const save = () => {
    if (needed === null || !next) return;
    const before = applyChanges(store.getData(), [put("maybeBoxes", unanswered)]);
    void commit([
      ...revisitMaybeBox(before, box.id, { needed, next, revisitOn: until, note }, now()),
      ...keepMaybeLook(store.getData(), box.id, null, now()),
    ]);
    stopKeeping();
    setSaved(true);
  };
  /** After the end, whatever they went back and changed is saved too. */
  const go = (away: () => void) => {
    if (saved && hasChanged()) save();
    away();
  };

  if (ended) {
    const { title, body } = maybeFinish(box);
    return (
      <Flow
        step="finish"
        progress={{ at: 3, of: 3 }}
        onBack={() => setEnded(false)}
        onClose={onLeave}
        above={
          <Settle>
            <Spot name="box" size={140} trim />
          </Settle>
        }
        title={title}
        next={{ label: maybeWords.done, onPress: onLeave }}
      >
        <T>{body}</T>
      </Flow>
    );
  }

  if (look.step === "needed")
    return (
      <Flow
        step="needed"
        progress={{ at: 1, of: 3 }}
        onBack={() => go(onBack)}
        action={{ icon: "edit-2", label: maybeWords.change, onPress: onChange }}
        above={
          <View style={styles.label}>
            <BoxLabel small label={box.label} revisitOn={unanswered.revisitOn} />
            {box.where ? (
              <T tone="inkSoft" center>
                {words.where(box.where)}
              </T>
            ) : null}
          </View>
        }
        title={words.neededLabel}
        help={words.neededHelp}
        next={{ needs: needed === null && words.missing, onPress: () => edit({ step: "next" }) }}
        skip={{ label: words.notNow, onPress: () => go(onLeave) }}
      >
        <ChoiceList
          label={words.neededLabel}
          options={toOptions(neededLabels)}
          value={needed === null ? null : needed ? "yes" : "no"}
          onChange={(said) => edit({ needed: said === "yes" })}
        />
      </Flow>
    );

  return (
    <>
      <Flow
        step="next"
        progress={{ at: 2, of: 3 }}
        onBack={() => edit({ step: "needed" })}
        onClose={() => (saved ? go(onLeave) : setClosing(true))}
        over={box.label || maybeWords.noName}
        title={words.nextLabel}
        next={{
          label: words.save,
          needs: !next && words.missing,
          onPress: () => {
            save();
            setEnded(true);
          },
        }}
      >
        <Groups>
          <ChoiceList
            label={words.nextLabel}
            options={toOptions(nextLabels(!!needed))}
            value={next}
            onChange={(picked) => edit({ next: picked })}
          />
          {next === "waitMore" ? (
            <Enter>
              <Group label={words.dateLabel}>
                <DateChoice
                  label={words.dateLabel}
                  choices={[{ value: maybeRevisitDate(today), label: maybeWords.form.month }]}
                  ownLabel={maybeWords.form.ownDate}
                  min={addDays(today, 1)}
                  value={until}
                  onChange={(day) => edit({ until: day })}
                />
              </Group>
            </Enter>
          ) : null}
          <Field
            label={words.noteLabel}
            value={note}
            onChangeText={(text) => edit({ note: text })}
            multiline
          />
        </Groups>
      </Flow>
      <LeaveSheet
        open={closing}
        onStay={() => setClosing(false)}
        // It is kept as the page goes away.
        onKeep={onLeave}
        onDrop={() => {
          stopKeeping();
          void commit(keepMaybeLook(store.getData(), box.id, null, now()));
          onLeave();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  label: { gap: space.m, paddingBottom: space.s, maxWidth: size.control },
});
