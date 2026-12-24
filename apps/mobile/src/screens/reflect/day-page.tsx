import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { beliefLabels } from "@clearing/content/reframes";
import { pileWords } from "@clearing/content/sort";
import {
  dayToRead,
  deleteReflection,
  dropDraft,
  lineKey,
  notesOn,
  pilesSaid,
  saysQuiet,
  saysSort,
  sortsOn,
  undoChanges,
} from "@clearing/core";
import type { Data, DateKey, OwnLine, Reflection, SortSession, WentOut } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Notice, scaleOf, Screen, T, useSay, Written } from "@/components";
import { Ruled, Weather } from "@/components/art";
import { commit, store, useData, useToday } from "@/data";
import {
  feltLine,
  inAndOrdered,
  leftLine,
  Margin,
  noteLine,
  onLine,
  quietLine,
  sortedLine,
} from "@/screens/history/facts";
import { GreyLink } from "@/screens/notebook/grey-link";
import { now } from "@/services/clock";
import { gap, space, type, useTheme } from "@/theme";
import { wordsDraft } from "./change-words";
import { wentOutName } from "./names";
import { Own, OwnText, TakeOutContext, useTakeOut } from "./own-lines";
import { noteRemoved } from "./removed";
import { dateName } from "./when";

const words = history.day;

/** One day as it was written: a page of a notebook, with their own words first. */
export function DayPage({
  date,
  undo,
  onChange,
  onChangeWords,
}: {
  date: DateKey;
  /** Everything as it was before they changed this day a moment ago, to put it back. */
  undo: Data | null;
  /** All of it, while the day is open. */
  onChange?: () => void;
  /** Their own words, on any day. */
  onChangeWords: () => void;
}) {
  const router = useRouter();
  const today = useToday();
  const data = useData();
  const out = useTakeOut(date);
  const day = out.before?.day ?? dayToRead(data, date);
  const [removing, setRemoving] = useState(false);
  // Gone for the moment between deleting it and leaving.
  if (!day) return <Screen back>{null}</Screen>;

  const sorts = out.before?.sorts ?? sortsOn(data, date);
  const sortNotes = sorts.some((s) => s.hardest || s.easier);
  const wrote = !!(day.learned || day.reframe || sortNotes);
  const lines =
    wrote ||
    !!(day.cameIn.length || day.wentOut.length || day.arrived?.length) ||
    !!(day.urgesRidden || day.feelings.length || day.beliefs.length) ||
    notesOn(data, day).length > 0 ||
    sorts.some((sort) => saysSort(day, sort));
  const remove = () => {
    setRemoving(false);
    noteRemoved(date);
    router.dismissTo("/history");
    const from = store.getData();
    void commit([
      ...deleteReflection(from, date, now()),
      ...dropDraft(from, `words:${wordsDraft(date)}`),
    ]);
  };

  return (
    <Screen
      back
      backTo="/history"
      footer={
        out.before ? (
          <>
            <T as="small" tone="inkSoft">
              {history.takeOut.help}
            </T>
            <Button label={history.takeOut.done} onPress={out.stop} />
          </>
        ) : undefined
      }
    >
      <TakeOutContext value={out}>
        <View style={styles.head}>
          <View style={styles.date}>
            <T as="title">{dateName(date, today)}</T>
            {day.dayRating ? <T tone="inkSoft">{reflect.day.ratings[day.dayRating]}</T> : null}
          </View>
          {day.dayRating ? <Weather day={day.dayRating} size={72} /> : null}
        </View>
        {undo ? <Changed date={date} before={undo} /> : null}
        <Page day={day} sorts={sorts} />
      </TakeOutContext>
      {out.before ? null : (
        <View style={styles.end}>
          {onChange ? (
            <Button label={history.edit} kind="secondary" onPress={onChange} />
          ) : wrote ? (
            <Button label={history.edit} kind="secondary" onPress={onChangeWords} />
          ) : null}
          <View>
            {/* What they wrote after a sort is on no page of the look-back. */}
            {onChange && sortNotes ? (
              <GreyLink label={history.editNotes} onPress={onChangeWords} />
            ) : null}
            {lines ? <GreyLink label={history.takeOut.button} onPress={out.start} /> : null}
            <GreyLink label={history.remove.button} onPress={() => setRemoving(true)} />
          </View>
        </View>
      )}
      <Confirm
        open={removing}
        onClose={() => setRemoving(false)}
        title={history.remove.title}
        body={history.remove.body}
        confirmLabel={history.remove.yes}
        cancelLabel={history.remove.no}
        onConfirm={remove}
        danger
      />
    </Screen>
  );
}

/** What they changed is part of the day already. One press puts the day back the way it was. */
function Changed({ date, before }: { date: DateKey; before: Data }) {
  const [undone, setUndone] = useState(false);
  const { saved, undo, undone: isBack } = reflect.changed;
  useSay(undone ? isBack : saved);
  return (
    <Notice kind="good">
      <T>{undone ? isBack : saved}</T>
      {undone ? null : (
        <GreyLink
          label={undo}
          onPress={() => {
            void commit(undoChanges(store.getData(), date, before, now()));
            setUndone(true);
          }}
        />
      )}
    </Notice>
  );
}

/**
 * What is written on it. The note comes first and largest, or a kinder thought they chose to read
 * again. One they didn't keep stands in its place further down: some of those are hard on them.
 */
function Page({ day, sorts }: { day: Reflection; sorts: SortSession[] }) {
  const data = useData();
  const { learned, reframe } = day;
  const kept = !learned && reframe && day.keepThought;
  const left = leftLine(data, day);
  const felt = feltLine(day);
  const notes = notesOn(data, day);
  const { cameIn, ordered, arrived } = inAndOrdered(data, day);
  const inLine = (label: string, lines: { line: OwnLine; what: string; how?: string | null }[]) =>
    lines.length ? (
      <Margin label={label} wide={ordered.length > 0}>
        {lines.map(({ line, what, how }) => (
          <Own key={lineKey(line)} line={line} said={what}>
            <Thing what={what} how={how} />
          </Own>
        ))}
      </Margin>
    ) : null;
  const sorted = sorts.some((s) => saysSort(day, s) || s.hardest || s.easier);
  const some = learned || reframe || left || felt || notes.length || sorted;
  const plain = some ? "" : quietLine(data, day);
  const thought = (at: number) => ({ in: "reframe", at }) as const;
  return (
    <>
      {learned ? (
        <OwnText text={learned} line={(at) => ({ in: "learned", at })}>
          {(text) => <First whole={learned}>{text}</First>}
        </OwnText>
      ) : kept ? (
        <View>
          {day.question ? <Label>{day.question}</Label> : null}
          <OwnText text={reframe} line={thought}>
            {(text) => <First whole={reframe}>{text}</First>}
          </OwnText>
        </View>
      ) : null}
      {plain || left || felt || notes.length || day.beliefs.length || !saysQuiet(day) ? (
        <View style={styles.facts}>
          {plain ? <T>{plain}</T> : null}
          {inLine(history.cameIn, [
            ...cameIn.map(({ id, what, route }) => ({
              line: { in: "cameIn", id } as const,
              what: onLine(what),
              how: route && reflect.cameIn.routeSaid[route],
            })),
            ...arrived.map(({ id, what }) => ({
              line: { in: "arrived", id } as const,
              what: onLine(what),
              how: history.orderedBefore,
            })),
          ])}
          {inLine(
            history.ordered,
            ordered.map(({ id, what }) => ({
              line: { in: "cameIn", id } as const,
              what: onLine(what),
            })),
          )}
          {day.wentOut.length ? (
            <Margin label={history.wentOut} wide={ordered.length > 0}>
              {day.wentOut.map((t) => {
                const what = onLine(wentOutName(data, t));
                return (
                  <Own key={t.id} line={{ in: "wentOut", id: t.id }} said={what}>
                    <Thing
                      what={what}
                      how={t.way && reflect.wentOut.waySaid[t.way]}
                      also={keptToo(data.sorts, t) ? pileWords.keptToo : undefined}
                    />
                  </Own>
                );
              })}
            </Margin>
          ) : null}
          {notes.map((note) => {
            const said = noteLine(data, note);
            return (
              <Own key={note.key} line={{ in: "note", id: note.key }} said={said}>
                <T>{said}</T>
              </Own>
            );
          })}
          {left ? (
            <Own line={{ in: "leftThere" }} said={left}>
              <T>{left}</T>
            </Own>
          ) : null}
          {felt ? (
            <Own line={{ in: "feelings" }} said={felt}>
              <T>{felt}</T>
            </Own>
          ) : null}
          {day.beliefs.length ? (
            <View>
              <Label>{words.reasons}</Label>
              {day.beliefs.map((belief) => (
                <Own key={belief} line={{ in: "belief", belief }} said={beliefLabels[belief].label}>
                  <T>{beliefLabels[belief].label}</T>
                </Own>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {sorts.map((s) => {
        const said = saysSort(day, s);
        if (!said && !s.hardest && !s.easier) return null;
        return (
          <View key={s.id} style={styles.facts}>
            {said ? (
              <Own line={{ in: "sorted", id: s.id }} said={sortedLine(s)}>
                <T>{sortedLine(s)}</T>
              </Own>
            ) : null}
            {(["hardest", "easier"] as const).map((which) =>
              s[which] ? (
                <View key={which}>
                  <Label>{words[which]}</Label>
                  <OwnText text={s[which]} line={(at) => ({ in: which, id: s.id, at })}>
                    {(text) => <Written ruled>{text}</Written>}
                  </OwnText>
                </View>
              ) : null,
            )}
          </View>
        );
      })}
      {reframe && !kept ? (
        <View>
          <Label>{day.question ?? words.thought}</Label>
          <OwnText text={reframe} line={thought}>
            {(text) => <Written ruled>{text}</Written>}
          </OwnText>
        </View>
      ) : null}
    </>
  );
}

/** They made a keep pile too. Without this the day reads as if all of it went. */
const keptToo = (sorts: Record<string, SortSession>, { sortId }: WentOut) => {
  const sort = sorts[sortId ?? ""];
  return !!sort && pilesSaid(sort).keptToo;
};

/** Their first words of the day, larger than the rest unless there are a lot of them. */
function First({ whole, children }: { whole: string; children: string }) {
  const { textScale } = useTheme();
  if (whole.length > LONG) return <Written ruled>{children}</Written>;
  const scale = scaleOf("title", textScale);
  const line = 42 * scale;
  return (
    <Ruled line={line}>
      <T as="written" style={{ fontSize: type.title.size * scale, lineHeight: line }}>
        {children}
      </T>
    </Ruled>
  );
}
const LONG = 110;

const Label = ({ children }: { children: string }) => (
  <T as="small" tone="inkSoft" level={2}>
    {children}
  </T>
);

/** "Some things from “the laundry basket”, to the trash. You kept some too." */
function Thing({ what, how, also }: { what: string; how?: string | null; also?: string }) {
  return (
    <T>
      {what}
      <T tone="inkSoft">
        {how ? `, ${how}` : ""}
        {also ? `. ${also}` : ""}
      </T>
    </T>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: space.m, marginBottom: space.s },
  date: { flex: 1, gap: gap.overTitle },
  facts: { gap: space.m },
  end: { gap: space.m, marginTop: space.l },
});
