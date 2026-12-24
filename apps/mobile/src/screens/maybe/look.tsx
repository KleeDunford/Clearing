import {
  applyChanges,
  isDueBox,
  keepMaybeLook,
  maybeAnswer,
  maybeNotToday,
  put,
  revisitMaybeBox,
} from "@clearing/core";
import type { MaybeBox, MaybeLook } from "@clearing/core";
import {
  maybeFinish,
  maybeWords,
  neededLabels,
  nextLabels,
  restLabels,
} from "@clearing/content/maybe";
import { toOptions } from "@clearing/content/pause";
import { sortWords } from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, ChoiceList, Field, Flow, Group, Groups, say, T } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { commit, store, useToday } from "@/data";
import { LeaveSheet } from "@/screens/sort/leave-sheet";
import { WayOutFields } from "@/screens/sort/way-out";
import { AnotherDay } from "@/screens/today/another-day";
import { now } from "@/services/clock";
import { size, space } from "@/theme";
import { BoxLabel } from "./box-fields";
import { BoxDay } from "./date-choice";
import { useKeptLook } from "./kept-look";

const words = maybeWords.revisit;

/**
 * The day a box comes up. First what they already know without opening it, then what happens to it.
 * Where they take something out and keep it, what happens to the rest, and for what goes, how and when
 * it leaves.
 * The box itself changes only when they save, and what they have said so far is kept until then.
 * From the end they can go back and answer differently: the new answer replaces the old one.
 */
export function Look({
  box,
  onBack,
  onLeave,
}: {
  box: MaybeBox;
  /** To the box's own page, when they came from there. */
  onBack: () => void;
  onLeave: () => void;
}) {
  const today = useToday();
  const [unanswered] = useState(box);
  const [due] = useState(() => isDueBox(box, today));
  const { look, edit, stopKeeping, hasChanged } = useKeptLook(box, today);
  const [saved, setSaved] = useState(false);
  const [ended, setEnded] = useState(false);
  const [closing, setClosing] = useState(false);
  const { needed, next, rest = null, until, note } = look;
  const plan = look.plan ?? { way: null, when: today };

  const save = (leaves: MaybeLook["plan"] = look.plan) => {
    const answer = maybeAnswer({ ...look, plan: leaves });
    if (!answer) return;
    const before = applyChanges(store.getData(), [put("maybeBoxes", unanswered)]);
    void commit([
      ...revisitMaybeBox(before, box.id, answer, now()),
      ...keepMaybeLook(store.getData(), box.id, null, now()),
    ]);
    stopKeeping();
    setSaved(true);
  };
  const end = (leaves?: MaybeLook["plan"]) => {
    save(leaves);
    setEnded(true);
  };
  const notToday = () => {
    void commit(maybeNotToday(store.getData(), box.id, now()));
    say(words.putOff);
    onLeave();
  };
  /** After the end, whatever they went back and changed is saved too. */
  const go = (away: () => void) => {
    if (saved && hasChanged()) save();
    away();
  };

  if (ended) {
    const { title, lines } = maybeFinish(box, today);
    return (
      <Flow
        step="finish"
        progress={{ at: 5, of: 5 }}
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
        {lines.map((line) => (
          <T key={line}>{line}</T>
        ))}
      </Flow>
    );
  }

  if (look.step === "needed")
    return (
      <Flow
        step="needed"
        progress={{ at: 1, of: 5 }}
        onBack={() => go(onBack)}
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
        footer={
          due ? (
            <>
              <Button kind="quiet" label={words.notToday} onPress={notToday} />
              <AnotherDay
                action={{ kind: "maybe", id: box.id }}
                onAnswer={({ said, rule }) => {
                  void commit(rule(store.getData(), now()));
                  say(said);
                  onLeave();
                }}
              />
            </>
          ) : null
        }
      >
        <ChoiceList
          label={words.neededLabel}
          options={toOptions(neededLabels)}
          value={needed === null ? null : needed ? "yes" : "no"}
          onChange={(said) => edit({ needed: said === "yes" })}
        />
      </Flow>
    );

  const leaveSheet = (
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
  );

  const askToClose = () => (saved ? go(onLeave) : setClosing(true));
  const over = box.label || maybeWords.noName;
  const day = (
    <Enter>
      <Group label={words.dateLabel}>
        <BoxDay label={words.dateLabel} value={until} onChange={(on) => edit({ until: on })} />
      </Group>
    </Enter>
  );

  if (look.step === "plan")
    return (
      <>
        <Flow
          step="plan"
          progress={{ at: 4, of: 5 }}
          onBack={() => edit({ step: next === "keptSome" ? "rest" : "next" })}
          onClose={askToClose}
          over={over}
          title={maybeWords.plan.title}
          help={maybeWords.plan.help}
          next={{
            label: sortWords.plan.next,
            needs: !plan.way && sortWords.plan.missing,
            onPress: () => end(plan),
          }}
          skip={{ label: sortWords.plan.skip, onPress: () => end(null) }}
        >
          <Groups>
            <WayOutFields plan={plan} onChange={(leaves) => edit({ plan: leaves })} />
          </Groups>
        </Flow>
        {leaveSheet}
      </>
    );

  if (look.step === "rest")
    return (
      <>
        <Flow
          step="rest"
          progress={{ at: 3, of: 5 }}
          onBack={() => edit({ step: "next" })}
          onClose={askToClose}
          over={over}
          title={words.restLabel}
          next={{
            needs: !rest && words.missing,
            onPress: () => (rest === "letGo" ? edit({ step: "plan", plan }) : end()),
          }}
        >
          <Groups>
            <ChoiceList
              label={words.restLabel}
              options={toOptions(restLabels)}
              value={rest}
              onChange={(picked) => edit({ rest: picked })}
            />
            {rest === "waitMore" ? day : null}
          </Groups>
        </Flow>
        {leaveSheet}
      </>
    );

  return (
    <>
      <Flow
        step="next"
        progress={{ at: 2, of: 5 }}
        onBack={() => edit({ step: "needed" })}
        onClose={askToClose}
        over={over}
        title={words.nextLabel}
        next={{
          needs: !next && words.missing,
          onPress: () =>
            next === "letGo"
              ? edit({ step: "plan", plan })
              : next === "keptSome"
                ? edit({ step: "rest" })
                : end(),
        }}
      >
        <Groups>
          <ChoiceList
            label={words.nextLabel}
            options={toOptions(nextLabels(!!needed))}
            value={next}
            onChange={(picked) => edit({ next: picked })}
          />
          {next === "waitMore" ? day : null}
          <Field
            label={words.noteLabel}
            value={note}
            onChangeText={(text) => edit({ note: text })}
            multiline
          />
        </Groups>
      </Flow>
      {leaveSheet}
    </>
  );
}

const styles = StyleSheet.create({
  label: { gap: space.m, paddingBottom: space.s, maxWidth: size.control },
});
