import {
  addDays,
  answerLeaving,
  applyChanges,
  asksWhichDay,
  isAfterLastDay,
  lastDayBack,
  lastDayGone,
  leaveAnotherWay,
  leavingPlanOf,
  leftOnDay,
  leftSince,
  moveLeaving,
  undoLeaving,
} from "@clearing/core";
import type { Change, Data, DateKey, Leaving, Ms, WayOut } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { leavingName, leavingWords, wayLabels } from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, ChoiceList, DayPicker, Sheet, T, useReveal } from "@/components";
import { store, useToday } from "@/data";
import { now } from "@/services/clock";
import { space, useRoom } from "@/theme";
import { LastDay } from "./last-day";
import { BackBy } from "./way-out";

type Rule = (data: Data, now: Ms) => Change[];
/** What they said about it: what to write down, what to say back once, and the way to take it back. */
export interface LeavingSaid {
  label: string;
  said: string;
  rule: Rule;
  undo: Rule;
}

/**
 * The answers to "Are the jars and lids gone?", wherever it is asked: on Today, on What's waiting, on
 * the page of a Maybe box. They work before its day as well, without "Not today". Whoever shows them
 * commits `rule`, says `said` in place of them, and offers `undo`.
 *
 * On Today what is said back names the thing, because the question is gone then, and the card has no
 * more than an evening needs. Where they look at it by themselves, how it leaves can be changed too.
 */
export function LeavingAnswers({
  it,
  onAnswer,
  onToday = false,
}: {
  it: Leaving;
  onAnswer: (answer: LeavingSaid) => void;
  onToday?: boolean;
}) {
  const today = useToday();
  const narrow = useRoom().width < 300;
  const [asking, setAsking] = useState<"which" | "move" | "way" | null>(null);
  const { many } = leavingName(it);
  const { plan } = it;
  const words = leavingWords.answers(many);
  const { said, whichDay } = leavingWords;
  const ref = { from: it.from, id: it.id };

  const answer = (label: string, back: string, rule: Rule) => {
    const before = leavingPlanOf(store.getData(), ref);
    setAsking(null);
    onAnswer({
      label,
      said: back,
      rule,
      undo: (data, at) => undoLeaving(data, ref, before, at),
    });
  };
  const left = (day: DateKey) =>
    answer(words.gone, said.gone(day, today, onToday ? it : undefined), (data, at) =>
      leftOnDay(data, ref, day, at),
    );
  const move = (day: DateKey) =>
    answer(words.another, said.moved(day, today, it, onToday), (data, at) =>
      moveLeaving(data, ref, day, at),
    );
  const keep = () =>
    answer(words.keep, said.keep(it, onToday), (data, at) => answerLeaving(data, ref, "kept", at));
  const change = (how: { way: WayOut; backBy: DateKey | null }) => {
    const rule: Rule = (data, at) => leaveAnotherWay(data, ref, how, at);
    // What it comes to is said back, with its day.
    const next = planAfter(rule, ref);
    if (next) answer(words.otherWay, said.otherWay(next, today, it, onToday), rule);
  };

  // The last day to return it has passed: how it leaves is then as good an answer as that it has.
  const late = lastDayGone(plan, today) !== null;
  const asked = plan.when <= today;
  // Today holds out what has a later day when the last one is near.
  const canWait = asked || (onToday && lastDayBack(plan, today) !== null);
  const gone = {
    label: words.gone,
    onPress: () => (asksWhichDay(store.getData(), ref, now()) ? setAsking("which") : left(today)),
  };
  const notToday = {
    label: words.notToday,
    onPress: () =>
      answer(words.notToday, said.notToday(it, today, onToday), (data, at) =>
        answerLeaving(data, ref, "tomorrow", at),
      ),
  };
  const otherWay = { label: words.otherWay, onPress: () => setAsking("way") };
  const pair = [gone, ...(late ? [otherWay] : canWait ? [notToday] : [])];
  // Nobody bought it by the day they picked.
  const unsold = plan.way === "sell" && asked;
  const quiet = [
    ...(late && asked ? [notToday] : []),
    { label: words.another, onPress: () => setAsking("move") },
    ...(plan.way && !late && (unsold || !onToday) ? [otherWay] : []),
    { label: words.keep, onPress: keep },
  ];
  const yesterday = addDays(today, -1);
  const since = leftSince(store.getData(), ref) ?? today;
  const wentYesterday = since <= yesterday;
  return (
    <View>
      <View style={narrow ? styles.under : styles.beside}>
        {pair.map((button) => (
          <Button key={button.label} kind="secondary" {...button} style={!narrow && styles.fill} />
        ))}
      </View>
      <View style={styles.quiet}>
        {quiet.map((button) => (
          <Button key={button.label} kind="quiet" {...button} style={styles.link} />
        ))}
        {onToday ? null : <LastDay of={ref} style={styles.link} />}
      </View>
      <DaySheet
        open={asking === "which"}
        onClose={() => setAsking(null)}
        title={whichDay.title}
        days={[
          { label: whichDay.today, day: today },
          ...(wentYesterday ? [{ label: whichDay.yesterday, day: yesterday }] : []),
        ]}
        other={since < yesterday ? whichDay.other : null}
        min={since}
        max={today}
        save={whichDay.save}
        onPick={left}
      />
      <MoveSheet it={it} open={asking === "move"} onClose={() => setAsking(null)} onPick={move} />
      {plan.way ? (
        <WaySheet
          now={plan.way}
          open={asking === "way"}
          onClose={() => setAsking(null)}
          onKeep={keep}
          onPick={change}
        />
      ) : null}
    </View>
  );
}

/** The plan as it would be. Nothing is saved. */
const planAfter = (rule: Rule, ref: Pick<Leaving, "from" | "id">) =>
  leavingPlanOf(applyChanges(store.getData(), rule(store.getData(), now())), ref);

/** Another day for it. What can go back until some day is offered no day after that one by itself. */
function MoveSheet({
  it,
  open,
  onClose,
  onPick,
}: {
  it: Leaving;
  open: boolean;
  onClose: () => void;
  onPick: (day: DateKey) => void;
}) {
  const today = useToday();
  const { anotherDay, afterLastDay } = leavingWords;
  const { many } = leavingName(it);
  const [tomorrow, week] = [addDays(today, 1), addDays(today, 7)];
  const last = it.plan.way === "return" && it.plan.backBy ? it.plan.backBy : null;
  const second =
    !last || last <= today || last >= week
      ? [{ label: anotherDay.week, day: week }]
      : last > tomorrow
        ? [{ label: anotherDay.lastDay(last), day: last }]
        : [];
  const gone = lastDayGone(it.plan, today) !== null;
  return (
    <DaySheet
      open={open}
      onClose={onClose}
      title={anotherDay.title}
      about={leavingWords.goesBack(it.plan, today, many)}
      warn={(day) => (!gone && isAfterLastDay(it.plan, day) ? afterLastDay(many) : "")}
      days={[{ label: anotherDay.tomorrow, day: tomorrow }, ...second]}
      other={anotherDay.own}
      min={today}
      save={anotherDay.save}
      onPick={onPick}
    />
  );
}

/** Another way out than the one it has, or no way out: it can stay. */
function WaySheet({
  now: is,
  open,
  onClose,
  onKeep,
  onPick,
}: {
  now: WayOut;
  open: boolean;
  onClose: () => void;
  onKeep: () => void;
  onPick: (how: { way: WayOut; backBy: DateKey | null }) => void;
}) {
  const { otherWay } = leavingWords;
  const today = useToday();
  const [way, setWay] = useState<WayOut | "keep" | null>(null);
  const [backBy, setBackBy] = useState<DateKey | null>(null);
  // It comes up under a list that can be longer than the screen.
  const lastDay = useReveal(way === "return");
  const close = () => {
    setWay(null);
    setBackBy(null);
    onClose();
  };
  const save = () => {
    if (!way) return;
    close();
    if (way === "keep") onKeep();
    else onPick({ way, backBy });
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      title={otherWay.title}
      buttons={<Button label={otherWay.save} needs={!way && otherWay.missing} onPress={save} />}
    >
      <ChoiceList
        label={otherWay.title}
        options={[
          // Without the line about selling it by "that day": there is no day on this page.
          ...toOptions(wayLabels).flatMap(({ value, label }) =>
            value === is ? [] : [{ value, label }],
          ),
          { value: "keep" as const, label: otherWay.keep },
        ]}
        value={way}
        onChange={setWay}
      />
      <View ref={lastDay}>
        {way === "return" ? <BackBy day={backBy} min={today} onChange={setBackBy} /> : null}
      </View>
    </Sheet>
  );
}

/** A day in one press, or any other from a month. */
function DaySheet({
  open,
  onClose,
  title,
  about,
  warn,
  days,
  other,
  min,
  max,
  save,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** What is good to know before they pick. */
  about?: string;
  /** What is true of the day they picked themselves. */
  warn?: (day: DateKey) => string;
  days: { label: string; day: DateKey }[];
  /** Null where the days above are all there are. */
  other: string | null;
  min: DateKey;
  max?: DateKey;
  save: string;
  onPick: (day: DateKey) => void;
}) {
  const [own, setOwn] = useState<DateKey | null>(null);
  const start = max ?? days[0]!.day;
  const close = (then: () => void) => {
    setOwn(null);
    then();
  };
  return (
    <Sheet
      open={open}
      onClose={() => close(onClose)}
      title={title}
      buttons={
        own ? (
          <Button label={save} onPress={() => close(() => onPick(own))} />
        ) : (
          <>
            {days.map(({ label, day }) => (
              <Button key={label} kind="secondary" label={label} onPress={() => onPick(day)} />
            ))}
            {other ? <Button kind="secondary" label={other} onPress={() => setOwn(start)} /> : null}
          </>
        )
      }
    >
      {about ? <T>{about}</T> : null}
      {own ? <DayPicker label={title} min={min} max={max} value={own} onChange={setOwn} /> : null}
      {own && warn?.(own) ? <T>{warn(own)}</T> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  under: { gap: space.s },
  beside: { flexDirection: "row", gap: space.s },
  fill: { flex: 1, paddingHorizontal: space.s },
  // Its buttons bring air of their own.
  quiet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: space.m,
    marginBottom: -10,
  },
  link: { minHeight: 48, paddingHorizontal: space.xs, paddingVertical: space.s },
});
