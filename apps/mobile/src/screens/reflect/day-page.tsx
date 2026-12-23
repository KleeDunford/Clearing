import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { beliefLabels } from "@clearing/content/reframes";
import {
  deleteReflection,
  keepUnfinished,
  saysQuiet,
  sortsOn,
  unfinishedDay,
} from "@clearing/core";
import type { DateKey, Reflection, SortSession } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Notice, scaleOf, Screen, T, Written } from "@/components";
import { Ruled, Weather } from "@/components/art";
import { commit, store, useData, useToday } from "@/data";
import { GreyLink } from "@/screens/notebook/grey-link";
import { now } from "@/services/clock";
import { gap, space, type, useTheme } from "@/theme";
import { wentOutName } from "./names";
import { Own, TakeOutContext, useTakeOut, useTakeOutList } from "./own-lines";
import { noteRemoved } from "./removed";
import { dateName } from "./when";

const words = history.day;

/** One day as it was written: a page of a notebook, with their own words first. */
export function DayPage({ date, onChange }: { date: DateKey; onChange?: () => void }) {
  const router = useRouter();
  const today = useToday();
  const data = useData();
  const day = data.reflections[date];
  const out = useTakeOut(date);
  const [removing, setRemoving] = useState(false);
  // Gone for the moment between deleting it and leaving.
  if (!day) return <Screen back>{null}</Screen>;

  const sorts = sortsOn(data, date);
  const half = onChange && unfinishedDay(data, date);
  const sorted = sorts.some((s) => s.hardest || s.easier);
  const own = day.learned || day.reframe || sorted || day.cameIn.length || day.wentOut.length;
  const remove = () => {
    setRemoving(false);
    noteRemoved(date);
    router.dismissTo("/history");
    void commit(deleteReflection(store.getData(), date, now()));
  };

  return (
    <Screen
      back
      backTo="/history"
      footer={
        out.on ? (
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
        {half ? (
          <Notice icon="edit-2">
            <T>{reflect.halfChanged.body}</T>
            <Button label={reflect.halfChanged.goOn} onPress={onChange} />
            <Button
              label={reflect.halfChanged.drop}
              kind="quiet"
              onPress={() => void commit(keepUnfinished(store.getData(), date, null, now()))}
            />
          </Notice>
        ) : null}
        <Page day={day} sorts={sorts} />
      </TakeOutContext>
      {out.on ? null : (
        <View style={styles.end}>
          {onChange && !half ? (
            <Button label={history.edit} kind="secondary" onPress={onChange} />
          ) : null}
          <View>
            {/* While the day is open, changing it does this too. What they wrote after a sort is
                on no other page. */}
            {own && (!onChange || sorted) ? (
              <GreyLink label={history.takeOut.button} onPress={out.start} />
            ) : null}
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

/**
 * What is written on it. The note comes first and largest, or a kinder thought they chose to read
 * again. One they didn't keep stands in its place further down: some of those are hard on them.
 */
function Page({ day, sorts }: { day: Reflection; sorts: SortSession[] }) {
  const data = useData();
  const out = useTakeOutList();
  const learned = { in: "learned" } as const;
  const reframe = { in: "reframe" } as const;
  const note = day.learned || out.was(learned);
  const thought = day.reframe || out.was(reframe);
  const kept = !note && day.reframe && day.keepThought;
  const cameIn = out.with("cameIn", day.cameIn);
  const wentOut = out.with("wentOut", day.wentOut);
  return (
    <>
      {note ? (
        <Own line={learned} said={day.learned}>
          <First>{day.learned}</First>
        </Own>
      ) : kept ? (
        <Own line={reframe} said={day.reframe}>
          <First>{day.reframe}</First>
        </Own>
      ) : null}
      <View style={styles.facts}>
        {saysQuiet(day) && !sorts.length && !day.urgesRidden && <T>{history.quiet}</T>}
        {cameIn.length > 0 && (
          <Margin label={words.cameIn}>
            {cameIn.map((t) => (
              <Own key={t.id} line={{ in: "cameIn", id: t.id }} said={t.what}>
                <Thing what={t.what} how={t.route && reflect.cameIn.routes[t.route]} />
              </Own>
            ))}
          </Margin>
        )}
        {wentOut.length > 0 && (
          <Margin label={words.wentOut}>
            {wentOut.map((t) => (
              <Own key={t.id} line={{ in: "wentOut", id: t.id }} said={wentOutName(data, t)}>
                <Thing what={wentOutName(data, t)} how={t.way && reflect.wentOut.ways[t.way]} />
              </Own>
            ))}
          </Margin>
        )}
        {day.urgesRidden > 0 && <T>{words.leftTimes(day.urgesRidden)}</T>}
        {day.feelings.length > 0 && (
          <T>{words.felt(day.feelings.map((f) => reflect.felt.feelings[f]))}</T>
        )}
        {day.beliefs.length > 0 && (
          <View>
            <Label>{words.reasons}</Label>
            {day.beliefs.map((b) => (
              <T key={b}>{beliefLabels[b].label}</T>
            ))}
          </View>
        )}
      </View>
      {sorts.map((s) => (
        <View key={s.id} style={styles.facts}>
          <T>{history.sorted(Math.round(s.actualSeconds / 60), s.area)}</T>
          {(["hardest", "easier"] as const).map((which) =>
            s[which] || out.was({ in: which, id: s.id }) ? (
              <View key={which}>
                <Label>{words[which]}</Label>
                <Own line={{ in: which, id: s.id }} said={s[which]}>
                  <Written ruled>{s[which]}</Written>
                </Own>
              </View>
            ) : null,
          )}
        </View>
      ))}
      {thought && !kept ? (
        <View>
          <Label>{words.thought}</Label>
          <Own line={reframe} said={day.reframe}>
            <Written ruled>{day.reframe}</Written>
          </Own>
        </View>
      ) : null}
    </>
  );
}

/** Their first words of the day, larger than the rest unless there are a lot of them. */
function First({ children }: { children: string }) {
  const { textScale } = useTheme();
  if (children.length > LONG) return <Written ruled>{children}</Written>;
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

/** "In" and "Out" stand in the margin, and the things beside them. */
function Margin({ label, children }: { label: string; children: ReactNode }) {
  const { textScale } = useTheme();
  return (
    <View style={styles.margin}>
      <T
        as="label"
        tone="inkSoft"
        level={3}
        style={{ width: 40 * textScale, lineHeight: type.body.line * textScale }}
      >
        {label}
      </T>
      <View style={styles.things}>{children}</View>
    </View>
  );
}

const Label = ({ children }: { children: string }) => (
  <T as="small" tone="inkSoft" level={3}>
    {children}
  </T>
);

function Thing({ what, how }: { what: string; how: string | null }) {
  return (
    <T>
      {what || reflect.unnamed}
      {how ? <T tone="inkSoft">{words.how(how)}</T> : null}
    </T>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: space.m, marginBottom: space.s },
  date: { flex: 1, gap: gap.overTitle },
  facts: { gap: space.m },
  margin: { flexDirection: "row", gap: space.s },
  things: { flex: 1, gap: space.xs },
  end: { gap: space.m, marginTop: space.l },
});
