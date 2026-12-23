import { safetyWords } from "@clearing/content/safety";
import { journalDateFor, safetyOf, safetySteps, supportNeeded } from "@clearing/core";
import type { SafetyState, SafetyStep } from "@clearing/core";
import { useRouter } from "expo-router";
import {
  Button,
  Card,
  Columns,
  HelpLink,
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
import { useDay } from "../rooms/dates";
import { nextStep } from "./next-step";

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
  const reason = supportNeeded(data)[0];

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
          {first ? (
            <Card>
              <T as="heading">{safetyWords.items[first.item].name}</T>
              <T as="label" tone="inkSoft">
                {stepLabel(data, first)}
              </T>
              <T>{nextStep(data, first.item) ?? safetyWords.item.allDone}</T>
              <Button
                label={words.start}
                onPress={() => router.push(`/safety?item=${first.item}`)}
              />
            </Card>
          ) : (
            <Spot name="hall" size={140} trim />
          )}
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
          {reason ? (
            <Notice kind="help" title={safetyWords.support.title}>
              <T>{safetyWords.support.reasons[reason]}</T>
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
          {reason ? null : <HelpLink />}
        </Sections>
      </Columns>
    </Screen>
  );
}

const stepLabel = (data: Parameters<typeof nextStep>[0], { item }: SafetyStep) => {
  const next = nextStep(data, item);
  return next === safetyWords.items[item].fixes[0] ? safetyWords.item.first : safetyWords.item.next;
};

/** Names on ruled lines, each opening its own page. What is fixed has its tick and its day. */
function Rows({ title, steps }: { title?: string; steps: readonly SafetyStep[] }) {
  const router = useRouter();
  const day = useDay();
  const { fixedAt } = safetyOf(useData());
  const lines = (
    <Lines label={title ?? words.fine}>
      {steps.map(({ item, state }) => {
        const on = state === "fixed" && fixedAt[item];
        return (
          <Line
            key={item}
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
