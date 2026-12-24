import type { HelpAction } from "@clearing/content/help";
import { safetyAnswerSaid, safetyWords } from "@clearing/content/safety";
import {
  doSafetyStep,
  safetyOf,
  safetySteps,
  safetyStepsLeft,
  undoSafetyStep,
} from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import type { TextInstance } from "react-native";
import { Button, Line, Lines, Notice, Screen, Sections, T } from "@/components";
import { useChanged } from "@/components/steady";
import { useData } from "@/data";
import { Actions } from "../help/actions";
import { canCall } from "../help/device";
import { CheckList, CheckRow } from "../rooms/check-row";
import { useLeave } from "../rooms/leave";
import { CarefulWith } from "./careful-with";
import { Opens } from "./opens";
import { AskCard, FixedCard, save, StepCard } from "./step-card";

const words = safetyWords.item;

/**
 * One thing on the safety list, also straight from Today: the step they are on, on a card, with one
 * line to keep them safe. Everything else about it is a row under that, folded away.
 */
export function SafetyItemPage({ item }: { item: SafetyItem }) {
  const router = useRouter();
  const data = useData();
  /** Every step is done and it still isn't right, or they looked and aren't sure: who can help. */
  const [stuck, setStuck] = useState<"problem" | "unsure" | null>(null);
  const heading = useRef<TextInstance>(null);
  const {
    name,
    why,
    fixes,
    careful = safetyWords.careful.first,
    keep,
    call: whoToCall,
    phone,
  } = safetyWords.items[item];
  const { state } = safetySteps(data).find((s) => s.item === item)!;
  const answer = safetyOf(data).answers[item];
  const open = state === "problem" || state === "unsure" || state === "unanswered";
  const callNow = !!stuck && stuck === state;
  const leave = useLeave("/safety");
  const left = safetyStepsLeft(data, item, fixes);

  // What is on the card is another question now, and its buttons have moved.
  useChanged(`${state} ${callNow}`);

  return (
    <Screen back backTo="/safety" title={name} lede={why}>
      <Sections>
        {state === "problem" ? (
          <StepCard item={item} heading={heading} onNotQuite={() => setStuck("problem")} />
        ) : state === "fixed" ? (
          <FixedCard item={item} heading={heading} />
        ) : open && !callNow ? (
          <AskCard item={item} heading={heading} onUnsure={() => setStuck("unsure")} />
        ) : null}
        {callNow ? <WhoCanHelp title={safetyWords.did.stays} /> : null}
        {callNow && state === "unsure" ? <Button label={words.back} onPress={leave} /> : null}
        {state === "problem" && careful ? <T tone="inkSoft">{careful}</T> : null}

        <Lines>
          {open && careful ? (
            <Opens title={safetyWords.careful.title}>
              <T>{safetyWords.careful.stop}</T>
              {safetyWords.careful.items.map((line) => (
                <T key={line}>{line}</T>
              ))}
              <CarefulWith />
            </Opens>
          ) : null}
          {state === "na" ? null : (
            <Opens key={`${callNow}`} title={safetyWords.callTitle} startOpen={callNow}>
              <T>{whoToCall}</T>
              {/* The number is in the words above, for a device that can't call. */}
              {phone && canCall() ? <Actions actions={[call(phone)]} /> : null}
            </Opens>
          )}
          {state === "na" ? null : (
            <Opens title={words.all(fixes.length)}>
              {state === "problem" ? (
                <CheckList label={words.all(fixes.length)}>
                  {fixes.map((fix, i) => {
                    const on = !left.includes(fix);
                    const change = on ? undoSafetyStep : doSafetyStep;
                    return (
                      <CheckRow
                        key={fix}
                        on={on}
                        label={fix}
                        last={i === fixes.length - 1}
                        onChange={() => save((d, at) => change(d, item, fix, at))}
                      />
                    );
                  })}
                </CheckList>
              ) : (
                fixes.map((fix) => <T key={fix}>{fix}</T>)
              )}
            </Opens>
          )}
          {keep && state !== "fixed" && state !== "na" ? (
            <Opens title={words.keep}>
              {keep.map((line) => (
                <T key={line}>{line}</T>
              ))}
            </Opens>
          ) : null}
          {answer && answer !== "unsure" ? (
            <Line
              title={words.answer}
              detail={`${safetyWords.items[item].question} ${safetyAnswerSaid(item, answer)}`}
              onPress={() => router.push(`/safety?ask=${item}`)}
            />
          ) : null}
        </Lines>
      </Sections>
    </Screen>
  );
}

/** The way to people who carry, drive and fix. On the list, and when a thing isn't right yet. */
export function WhoCanHelp({ title, body }: { title: string; body?: string }) {
  const router = useRouter();
  return (
    <Notice kind="help" title={title}>
      {body ? <T>{body}</T> : null}
      <Button
        kind="secondary"
        label={safetyWords.support.button}
        onPress={() => router.push("/help?need=person")}
      />
    </Notice>
  );
}

/** The same button as in Help: it shows the number to use on any phone if nothing opens. */
const call = ({ label, number }: { label: string; number: string }): HelpAction => ({
  kind: "call",
  label,
  spoken: label.includes(number) ? label : `${label}, ${number}`,
  href: `tel:${number}`,
});
