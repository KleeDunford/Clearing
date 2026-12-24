import { letterWords, safetyWords } from "@clearing/content/safety";
import {
  journalDateFor,
  openLetter,
  safetyOf,
  safetyOpen,
  safetySteps,
  supportNeeded,
} from "@clearing/core";
import type { SafetyItem, SafetyNow } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Columns,
  Line,
  Lines,
  LinkRow,
  More,
  Screen,
  Section,
  Sections,
  T,
  Tick,
} from "@/components";
import { Spot } from "@/components/art";
import { useData, useToday } from "@/data";
import { space, useDrawing } from "@/theme";
import { useDay } from "../rooms/dates";
import { SafetyArt } from "./drawings";
import { WhoCanHelp } from "./item-page";
import { sendTitle } from "./send";
import { stepNow } from "./step-now";

const words = safetyWords.list;

/** The safety list: the next thing on a card, then what else is open, then what is right by now. */
export function SafetyList() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const [first, ...open] = safetyOpen(data, today);
  // A letter has a row of its own, whether there is one or not.
  const rest = open.filter((s) => s.item !== "housing");
  const having = (...states: SafetyNow["state"][]) =>
    rest.filter((s) => states.includes(s.state)).map((s) => s.item);
  const places = safetySteps(data).filter((s) => s.item !== "housing");
  const being = (...states: string[]) =>
    places.filter((s) => states.includes(s.state)).map((s) => s.item);
  const unasked = being("unanswered");
  const fixed = being("fixed");
  const fine = being("ok", "na");
  const { spot } = useDrawing();
  const all = safetyOpen(data, today);
  const summary = words.summary({
    problems: all.filter((s) => s.state === "problem").length,
    unsure: all.filter((s) => s.state === "unsure").length,
    unasked: unasked.length,
  });

  return (
    <Screen back backTo="/rooms" wide title={words.title} lede={summary}>
      <Columns>
        <Sections>
          {first ? <First next={first} /> : <Spot name="alarm" size={spot} trim />}
          {first?.item === "housing" ? null : <LetterRow />}
          {having("problem").length ? <Rows title={words.then} items={having("problem")} /> : null}
          {having("unsure").length ? (
            <Rows title={words.state.unsure} items={having("unsure")} />
          ) : null}
          {unasked.length ? (
            <Section title={words.state.unanswered} note={words.names(unasked)}>
              <Button
                kind={first ? "secondary" : "primary"}
                label={words.carryOn}
                onPress={() => router.push("/safety?ask=rest")}
              />
            </Section>
          ) : null}
        </Sections>
        <Sections>
          {fixed.length ? <Rows title={words.state.fixed} items={fixed} /> : null}
          <Button
            kind="secondary"
            icon="send"
            label={sendTitle()}
            onPress={() => router.push("/safety/send" as Href)}
          />
          {supportNeeded(data).length ? (
            <WhoCanHelp title={safetyWords.support.title} body={safetyWords.support.body} />
          ) : null}
          {fine.length ? (
            <More label={words.fine}>
              <Rows items={fine} />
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

/** The next thing that is open, and what there is to do about it. */
function First({ next: { item, state, route } }: { next: SafetyNow }) {
  const router = useRouter();
  const { card } = useDrawing();
  const step = stepNow(useData(), item);
  const day = useLetterDay();
  const { name, question } = safetyWords.items[item];
  const letter = item === "housing";
  const under = state === "unsure" ? "" : step ? safetyWords.item.step(step.at, step.of) : "";
  return (
    <Card>
      <View style={styles.top}>
        <View style={styles.name}>
          <T as="heading">{(letter && day) || name}</T>
          {under ? (
            <T as="label" tone="inkSoft">
              {under}
            </T>
          ) : null}
        </View>
        <SafetyArt item={item} size={card} trim />
      </View>
      <T>
        {state === "unsure"
          ? question
          : (step?.what ?? (letter ? letterWords.start : safetyWords.did.ask))}
      </T>
      <Button
        label={state === "unsure" ? words.look : step?.at === 1 ? words.start : words.goOn}
        onPress={() => router.push(route as Href)}
      />
    </Card>
  );
}

/** "Inspection on Friday, January 29". Empty without a letter, or without a day in it. */
export function useLetterDay(): string {
  const letter = openLetter(useData());
  const today = useToday();
  return letter?.day && letter.day >= today ? letterWords.day(letter.from, letter.day, today) : "";
}

/** The way to the letter: the one there is, or to say that there is one. */
function LetterRow() {
  const router = useRouter();
  const day = useLetterDay();
  const there = safetyOf(useData()).answers.housing === "problem";
  return (
    <LinkRow
      boxed
      spot="letter"
      title={there ? letterWords.name : letterWords.title}
      detail={there ? day || undefined : letterWords.row}
      onPress={() => router.push("/safety/letter" as Href)}
    />
  );
}

/** Names on ruled lines, each opening its own page. What is fixed has its tick and its day. */
function Rows({ title, items }: { title?: string; items: readonly SafetyItem[] }) {
  const router = useRouter();
  const day = useDay();
  const { answers, fixedAt } = safetyOf(useData());
  const { row } = useDrawing();
  const lines = (
    <Lines label={title ?? words.fine}>
      {items.map((item) => {
        const on = answers[item] === "ok" && fixedAt[item];
        return (
          <Line
            key={item}
            art={<SafetyArt item={item} size={row} />}
            title={safetyWords.items[item].name}
            detail={
              on ? day(journalDateFor(on)) : answers[item] === "na" ? words.state.na : undefined
            }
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
