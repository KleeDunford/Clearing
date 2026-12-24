import { letterHelp } from "@clearing/content/help";
import { letterWords as words, safetyWords } from "@clearing/content/safety";
import {
  doLetterStep,
  journalDateFor,
  lastLetter,
  letterDay,
  letterSteps,
  letterStepsDone,
  letterToAskAbout,
  openLetter,
  saveLetter,
  sayHowItWent,
  settleLetter,
  undoLetterStep,
} from "@clearing/core";
import type { Letter, LetterWent } from "@clearing/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useRef, useState } from "react";
import type { RefObject } from "react";
import { StyleSheet, View } from "react-native";
import type { TextInstance } from "react-native";
import {
  Button,
  Card,
  ChoiceList,
  Field,
  Line,
  Lines,
  moveFocus,
  Screen,
  Sections,
  Sheet,
  T,
} from "@/components";
import { Spot } from "@/components/art";
import { useChanged } from "@/components/steady";
import { store, useData, useDraft, useToday } from "@/data";
import { now } from "@/services/clock";
import { gap, space, useDrawing } from "@/theme";
import { Actions } from "../help/actions";
import { Resource } from "../help/resource";
import { CheckList, CheckRow } from "../rooms/check-row";
import { useDay } from "../rooms/dates";
import { useLeave } from "../rooms/leave";
import { Done } from "../rooms/steps";
import { LetterForm } from "./letter-form";
import { Opens } from "./opens";
import { save, StepCard } from "./step-card";
import type { StepNow } from "./step-now";

const PAGE = "/safety/letter";

/**
 * /safety/letter: "I have a letter, or an inspection". It asks who it is from and whether there is a
 * day in it, and then it is that letter's page: what to do first, one step at a time. ?edit=1 is the
 * two questions again, and ?edit=day the same with the calendar open.
 */
export function LetterScreen() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const leave = useLeave(PAGE);
  const letter = openLetter(useData());
  /** Just now, on this page: what they said about the day, or that it is settled. */
  const [ended, setEnded] = useState(false);
  const change = edit && letter;
  useChanged(letter ? "letter" : ended ? "ended" : "ask");
  if (ended && !letter) return <Settled onAnother={() => setEnded(false)} />;
  if (!letter || change)
    return (
      <LetterForm letter={letter} addDay={edit === "day"} onSaved={change ? leave : undefined} />
    );
  return <LetterPage letter={letter} onSettled={() => setEnded(true)} />;
}

function LetterPage({ letter, onSettled }: { letter: Letter; onSettled: () => void }) {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const heading = useRef<TextInstance>(null);
  /** The sheet for what it names. From its step, saving it is doing the step. */
  const [naming, setNaming] = useState<{ step?: StepNow } | null>(null);
  const { from, about, went } = letter;
  const day = letterDay(data);
  const asked = letterToAskAbout(data, today);
  const edit = (what: "1" | "day") => () => router.push(`${PAGE}?edit=${what}` as Href);
  const last = went?.at(-1)?.how;
  const settle = () => {
    save(settleLetter);
    onSettled();
  };
  const steps = letterSteps(letter);
  const did = letterStepsDone(letter);

  return (
    <Screen
      back
      backTo="/safety"
      title={day && !asked ? words.day(from, day, today) : words.name}
      lede={asked ? undefined : words.first}
    >
      <Sections>
        {asked ? (
          <HowItWent letter={asked} heading={heading} onPassed={onSettled} />
        ) : (
          <>
            {!day && last && last !== "passed" ? <T>{words.went.said[last]}</T> : null}
            <StepCard
              item="housing"
              heading={heading}
              helper={(step) =>
                // Some steps are theirs alone: a call to the number on the letter.
                step.button || step.letter === "legal" ? (
                  <Helper
                    step={step}
                    letter={letter}
                    onEdit={edit("1")}
                    onName={() => setNaming({ step })}
                  />
                ) : null
              }
              after={
                <>
                  <T ref={heading} as="heading">
                    {words.step.done}
                  </T>
                  <Button label={words.list} onPress={() => router.push("/safety")} />
                </>
              }
            />
          </>
        )}

        <Lines>
          <Opens title={words.time.title}>
            {words.time.body.map((line) => (
              <T key={line}>{line}</T>
            ))}
          </Opens>
          <Opens title={words.who}>
            <View style={styles.people}>
              <Resource resource={letterHelp.legal} />
              <Resource resource={letterHelp.counselor} />
            </View>
          </Opens>
          {asked ? null : (
            <Opens title={words.step.all(steps.length)}>
              <CheckList label={words.step.all(steps.length)}>
                {steps.map((step, i) => {
                  const on = did.includes(step);
                  const rule = on ? undoLetterStep : doLetterStep;
                  return (
                    <CheckRow
                      key={step}
                      on={on}
                      label={words.steps(letter)[step].do}
                      last={i === steps.length - 1}
                      onChange={() => save((d, at) => rule(d, step, at))}
                    />
                  );
                })}
              </CheckList>
            </Opens>
          )}
          {about || did.includes("names") ? (
            <Line
              title={words.about.title}
              own={about || undefined}
              onPress={() => setNaming({})}
            />
          ) : null}
          <Line title={safetyWords.title} onPress={() => router.push("/safety")} />
          {day || asked ? null : (
            <Line title={last ? words.newDay : words.addDay} onPress={edit("day")} />
          )}
          <Line title={words.change} onPress={edit("1")} />
        </Lines>
        <Button kind="quiet" label={words.settle} onPress={settle} />
      </Sections>
      <Naming
        letter={letter}
        open={!!naming}
        onClose={(saved) => {
          if (saved && naming?.step) save(naming.step.done);
          setNaming(null);
        }}
      />
    </Screen>
  );
}

/** What the app does for a step: a page that opens, somebody to ask, or something right here. */
function Helper({
  step: { letter: step, button, link },
  letter,
  onEdit,
  onName,
}: {
  step: StepNow;
  letter: Letter;
  onEdit: () => void;
  onName: () => void;
}) {
  const router = useRouter();
  if (step === "legal") {
    const who = letter.from === "unsure" ? letterHelp.counselor : letterHelp.legal;
    return <Actions actions={who.actions.slice(0, 1)} lead />;
  }
  const here = step === "names" ? onName : onEdit;
  return <Button label={button!} onPress={link ? () => router.push(link as Href) : here} />;
}

/** The day after: one question, and it can be skipped. */
function HowItWent({
  letter: { from, day },
  heading,
  onPassed,
}: {
  letter: Letter;
  heading: RefObject<TextInstance | null>;
  onPassed: () => void;
}) {
  const [how, setHow] = useState<LetterWent | null>(null);
  const title = words.went.title(from, day!);
  const say = (went: LetterWent | null) => {
    save((d, at) => sayHowItWent(d, went, at));
    if (went === "passed") onPassed();
    else moveFocus(heading);
  };
  return (
    <Card>
      <T ref={heading} as="heading">
        {title}
      </T>
      <ChoiceList label={title} options={words.went.options(from)} value={how} onChange={setHow} />
      <View style={styles.buttons}>
        <Button
          label={words.went.save}
          needs={!how && safetyWords.needsOne}
          onPress={() => how && say(how)}
        />
        <Button kind="quiet" label={words.went.skip} onPress={() => say(null)} />
      </View>
    </Card>
  );
}

/** What the letter names, in their words. It waits here while it is half typed. */
function Naming({
  letter,
  open,
  onClose,
}: {
  letter: Letter;
  open: boolean;
  onClose: (saved: boolean) => void;
}) {
  const [about, setAbout, draft] = useDraft(`letter:about:${letter.savedAt}`, letter.about);
  const { title, help, save: label } = words.about;
  return (
    <Sheet
      open={open}
      onClose={() => onClose(false)}
      title={title}
      buttons={
        <Button
          label={label}
          onPress={() => {
            void draft.save(saveLetter(store.getData(), { ...letter, about }, now()));
            onClose(!!about.trim());
          }}
        />
      }
    >
      <Field asked label={title} help={help} value={about} onChangeText={setAbout} multiline />
    </Sheet>
  );
}

/** Behind them. The next letter is another one. */
function Settled({ onAnother }: { onAnother: () => void }) {
  const leave = useLeave("/safety");
  const letter = lastLetter(useData());
  const day = useDay();
  const { spot } = useDrawing();
  if (!letter?.settledAt) return null;
  const passed = letter.went?.at(-1)?.how === "passed";
  return (
    <Screen
      back
      backTo="/safety"
      title={words.settled.title(letter.from, passed)}
      footer={<Button label={words.settled.done} onPress={leave} />}
    >
      <Spot name="letter" size={spot} trim />
      <Card>
        <Done title={words.settled.kept}>{day(journalDateFor(letter.settledAt))}</Done>
      </Card>
      <Button kind="quiet" label={words.settled.another} onPress={onAnother} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  people: { gap: space.xl },
  buttons: { gap: gap.under, marginTop: space.s },
});
