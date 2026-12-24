import { safetyWords } from "@clearing/content/safety";
import { journalDateFor, safetyOf, safetySteps, supportNeeded } from "@clearing/core";
import type { SafetyItem, SafetyState, SafetyStep } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Columns,
  Line,
  Lines,
  More,
  Notice,
  Screen,
  Section,
  Sections,
  T,
  Tick,
} from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { space, useDrawing } from "@/theme";
import { useDay } from "../rooms/dates";
import { SafetyArt } from "./drawings";
import { inTwo, stepNow } from "./step-now";

const words = safetyWords.list;

/** The safety list: what to fix first, then what to look at, then what they fixed. */
export function SafetyList() {
  const router = useRouter();
  const data = useData();
  const steps = safetySteps(data);
  const having = (...states: SafetyState[]) => steps.filter((s) => states.includes(s.state));
  const [first, ...problems] = having("problem");
  const unsure = having("unsure");
  const unasked = having("unanswered");
  const fixed = having("fixed");
  const fine = having("ok", "na");
  const { spot } = useDrawing();
  const hard = supportNeeded(data).length > 0;

  return (
    <Screen
      back
      backTo="/rooms"
      wide
      title={words.title}
      lede={words.summary(having("problem").length, unsure.length + unasked.length)}
    >
      <Columns>
        <Sections>
          {first ? <First item={first.item} /> : <Spot name="nightLight" size={spot} trim />}
          {problems.length ? <Rows title={words.then} steps={problems} /> : null}
          {unsure.length ? <Rows title={words.state.unsure} steps={unsure} /> : null}
          {unasked.length ? (
            <Section
              title={words.state.unanswered}
              note={unasked.map((s) => safetyWords.items[s.item].name).join(", ")}
            >
              <Button
                kind={first ? "secondary" : "primary"}
                label={words.carryOn}
                onPress={() => router.push("/safety?ask=rest")}
              />
            </Section>
          ) : null}
        </Sections>
        <Sections>
          {fixed.length ? <Rows title={words.state.fixed} steps={fixed} /> : null}
          {hard ? (
            <Notice kind="help" title={safetyWords.support.title}>
              <T>{safetyWords.support.body}</T>
              <Button
                kind="secondary"
                label={safetyWords.support.button}
                onPress={() => router.push("/help")}
              />
            </Notice>
          ) : null}
          {fine.length ? (
            <More label={words.fine}>
              <Rows steps={fine} />
            </More>
          ) : null}
          {unasked.length ? null : (
            <Button
              kind="quiet"
              label={words.again}
              onPress={() => router.push("/safety?ask=all")}
            />
          )}
        </Sections>
      </Columns>
    </Screen>
  );
}

/** The first thing to fix, and the step they are on with it. */
function First({ item }: { item: SafetyItem }) {
  const router = useRouter();
  const { card } = useDrawing();
  const step = stepNow(useData(), item);
  const { step: place, stepsDone } = safetyWords.item;
  return (
    <Card>
      <View style={styles.top}>
        <View style={styles.name}>
          <T as="heading">{safetyWords.items[item].name}</T>
          <T as="label" tone="inkSoft">
            {step ? place(step.at, step.of) : stepsDone}
          </T>
        </View>
        <SafetyArt item={item} size={card} trim />
      </View>
      <T>{step ? inTwo(step.text)[0] : safetyWords.items[item].question}</T>
      <Button
        label={step?.at === 1 ? words.start : words.goOn}
        onPress={() => router.push(`/safety?item=${item}`)}
      />
    </Card>
  );
}

/** Names on ruled lines, each opening its own page. What is fixed has its tick and its day. */
function Rows({ title, steps }: { title?: string; steps: readonly SafetyStep[] }) {
  const router = useRouter();
  const day = useDay();
  const { fixedAt } = safetyOf(useData());
  const { row } = useDrawing();
  const lines = (
    <Lines label={title ?? words.fine}>
      {steps.map(({ item, state }) => {
        const on = state === "fixed" && fixedAt[item];
        return (
          <Line
            key={item}
            art={<SafetyArt item={item} size={row} />}
            title={safetyWords.items[item].name}
            detail={on ? day(journalDateFor(on)) : state === "na" ? words.state.na : undefined}
            end={on ? <Tick /> : undefined}
            onPress={() => router.push(`/safety?item=${item}`)}
          />
        );
      })}
    </Lines>
  );
  return title ? <Section title={title}>{lines}</Section> : lines;
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  name: { flex: 1, gap: 2 },
});
