import type { HelpAction } from "@clearing/content/help";
import { safetyWords } from "@clearing/content/safety";
import {
  activeRooms,
  answerSafety,
  applyChanges,
  doSafetyStep,
  finishSteps,
  journalDateFor,
  notFixedYet,
  reopenSteps,
  safetyNotToday,
  safetyOf,
  safetySteps,
  safetyStepsLeft,
  undoSafetyStep,
} from "@clearing/core";
import type { Change, Data, Ms, SafetyAnswer, SafetyItem, SafetyState } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  ChoiceList,
  HelpLink,
  LinkRow,
  More,
  Notice,
  say,
  Screen,
  Section,
  Sections,
  T,
} from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { gap, space } from "@/theme";
import { Actions } from "../help/actions";
import { canCall } from "../help/device";
import { CheckList, CheckRow } from "../rooms/check-row";
import { useDay } from "../rooms/dates";
import { ROOM_ART } from "../rooms/drawings";
import { useLeave } from "../rooms/leave";
import { Done } from "../rooms/steps";
import { AddToRoomSheet, stepsLeft } from "./add-to-room";
import { CarefulWith } from "./careful-with";

/** These are about a letter or an alarm. There is no pile to be careful with. */
const NOTHING_TO_MOVE: readonly SafetyItem[] = ["housing", "alarms"];

const words = safetyWords.item;

/** Works one rule out on what is stored now, and saves it. */
const save = (rule: (data: Data, at: Ms) => Change[]) => {
  void commit(rule(store.getData(), now()));
};

/**
 * One thing on the safety list, also straight from Today: one step on a card, with "This is done"
 * and "Not today". Under it how to do it safely, the other steps, and who to call.
 */
export function SafetyItemPage({ item }: { item: SafetyItem }) {
  const router = useRouter();
  const data = useData();
  const [adding, setAdding] = useState(false);
  /** The step they have this minute said is done. */
  const [justDone, setJustDone] = useState<string | null>(null);
  const { name, why, fixes, call: whoToCall, phone } = safetyWords.items[item];
  const state = safetySteps(data).find((s) => s.item === item)!.state;
  const open = state === "problem" || state === "unsure" || state === "unanswered";
  const rooms = activeRooms(data);
  /** The room where some of these steps wait. */
  const room = rooms.find((r) => stepsLeft([r], fixes).length < fixes.length);
  const left = safetyStepsLeft(data, item, fixes);
  const onCard = state === "problem" ? (justDone ?? left[0]) : null;

  // What is on the card is another question now, and its buttons have moved.
  useChanged(`${state}${onCard}`);

  return (
    <Screen back backTo="/safety" over={safetyWords.list.state[state]} title={name} lede={why}>
      <Sections>
        <Card>
          {state === "problem" ? (
            justDone ? (
              <DidIt item={item} step={justDone} onNext={() => setJustDone(null)} />
            ) : (
              <NextStep item={item} step={left[0]} onDone={setJustDone} />
            )
          ) : state === "fixed" ? (
            <Fixed item={item} />
          ) : (
            <Ask item={item} state={state} />
          )}
        </Card>

        {open && !NOTHING_TO_MOVE.includes(item) ? (
          <Notice title={safetyWords.careful.title}>
            <T>{safetyWords.careful.first}</T>
            <T>{safetyWords.careful.stop}</T>
            <More label={safetyWords.careful.more}>
              {safetyWords.careful.items.map((line) => (
                <T key={line}>{line}</T>
              ))}
            </More>
            <CarefulWith />
          </Notice>
        ) : null}

        {state === "problem" ? (
          <Section title={words.others}>
            <CheckList label={words.others}>
              {fixes
                .filter((fix) => fix !== onCard)
                .map((fix, i, all) => {
                  const on = !left.includes(fix);
                  const change = on ? undoSafetyStep : doSafetyStep;
                  return (
                    <CheckRow
                      key={fix}
                      on={on}
                      label={fix}
                      last={i === all.length - 1}
                      onChange={() => save((d, at) => change(d, item, fix, at))}
                    />
                  );
                })}
            </CheckList>
            {justDone ? null : (
              <Button kind="secondary" label={words.fixed} onPress={() => markFixed(item)} />
            )}
          </Section>
        ) : state === "na" ? null : (
          <More label={open ? words.others : safetyWords.fixesLaterTitle}>
            {fixes.map((fix) => (
              <T key={fix}>{fix}</T>
            ))}
          </More>
        )}

        {state === "na" ? null : (
          <Section title={safetyWords.callTitle}>
            <T>{whoToCall}</T>
            {/* The number is in the words above, for a device that can't call. */}
            {phone && canCall() ? <Actions actions={[call(phone)]} /> : null}
          </Section>
        )}

        <View style={styles.end}>
          {open && room ? (
            <LinkRow
              boxed
              spot={ROOM_ART[room.kind]}
              title={safetyWords.addToRoom.open(room.name)}
              detail={safetyWords.addToRoom.there}
              onPress={() => router.push(`/room/${room.id}`)}
            />
          ) : null}
          {state === "problem" && stepsLeft(rooms, left).length ? (
            <Button
              kind="quiet"
              icon="plus"
              label={room ? safetyWords.addToRoom.more : safetyWords.addToRoom.button}
              onPress={() => setAdding(true)}
            />
          ) : null}
          {state === "unsure" || state === "unanswered" ? null : (
            <Button
              kind="quiet"
              label={words.change}
              onPress={() => router.push(`/safety?ask=${item}`)}
            />
          )}
          <HelpLink />
        </View>
      </Sections>
      <AddToRoomSheet item={item} open={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}

/** One small step. The rest of the page can wait. */
function NextStep({
  item,
  step,
  onDone,
}: {
  item: SafetyItem;
  /** Missing once every step here is done. */
  step?: string;
  onDone: (step: string) => void;
}) {
  const leave = useLeave("/safety");
  const { fixes, question } = safetyWords.items[item];
  const notToday = (
    <Button
      kind="quiet"
      label={words.notToday}
      onPress={() => {
        save(safetyNotToday);
        leave();
      }}
    />
  );
  if (!step)
    return (
      <>
        <T as="heading">{question}</T>
        <T>{words.allDone}</T>
        <View style={styles.buttons}>
          <Button label={safetyWords.answers.ok} onPress={() => markFixed(item)} />
          {notToday}
        </View>
      </>
    );
  return (
    <>
      <T as="heading">{step === fixes[0] ? words.first : words.next}</T>
      <T>{step}</T>
      <View style={styles.buttons}>
        <Button
          label={words.didIt}
          onPress={() => {
            tap("done");
            save((d, at) => doSafetyStep(d, item, step, at));
            say(`${words.stepDone}. ${question}`);
            onDone(step);
          }}
        />
        {notToday}
      </View>
    </>
  );
}

/** After a step: is it all right now? Both answers are fine, and so is leaving it there. */
function DidIt({ item, step, onNext }: { item: SafetyItem; step: string; onNext: () => void }) {
  return (
    <>
      <Done title={words.stepDone}>{step}</Done>
      <T as="strong">{safetyWords.items[item].question}</T>
      <View style={styles.buttons}>
        <Button label={safetyWords.answers.ok} onPress={() => markFixed(item)} />
        <Button kind="secondary" label={words.notYet} onPress={onNext} />
      </View>
    </>
  );
}

function Fixed({ item }: { item: SafetyItem }) {
  const leave = useLeave("/safety");
  const day = useDay();
  const fixedAt = safetyOf(useData()).fixedAt[item]!;
  return (
    <>
      <Done title={words.fixedNote}>{day(journalDateFor(fixedAt))}</Done>
      <View style={styles.buttons}>
        <Button label={words.back} onPress={leave} />
        <Button
          kind="quiet"
          label={words.undo}
          // The ticks this made in the rooms go too.
          onPress={() =>
            save((d, at) => {
              const again = notFixedYet(d, item, at);
              const { fixes } = safetyWords.items[item];
              return [...again, ...reopenSteps(applyChanges(d, again), fixes, fixedAt, at)];
            })
          }
        />
      </View>
    </>
  );
}

/** For something they aren't sure about, or that was fine: its question, right here. */
function Ask({ item, state }: { item: SafetyItem; state: SafetyState }) {
  const { question, help, none } = safetyWords.items[item];
  const { ok, problem } = safetyWords.answers;
  const options: { value: SafetyAnswer; label: string }[] = [
    { value: "ok", label: ok },
    { value: "problem", label: problem },
    ...(none ? [{ value: "na" as const, label: none }] : []),
  ];
  return (
    <>
      <T as="heading">{question}</T>
      {help ? (
        <T as="small" tone="inkSoft">
          {help}
        </T>
      ) : null}
      <ChoiceList
        label={question}
        options={options}
        value={state === "ok" || state === "na" ? state : null}
        onChange={(answer) => save((d, at) => answerSafety(d, item, answer, at))}
      />
    </>
  );
}

/** Fixed: the steps they put in a room for this are done with too. */
function markFixed(item: SafetyItem) {
  tap("done");
  save((d, at) => [
    ...answerSafety(d, item, "ok", at),
    ...finishSteps(d, safetyWords.items[item].fixes, at),
  ]);
  say(words.fixedNote);
}

/** The same button as in Help: it shows the number to use on any phone if nothing opens. */
const call = ({ label, number }: { label: string; number: string }): HelpAction => ({
  kind: "call",
  label,
  spoken: label.includes(number) ? label : `${label}, ${number}`,
  href: `tel:${number}`,
});

const styles = StyleSheet.create({
  buttons: { gap: gap.under },
  end: { gap: space.xs },
});
