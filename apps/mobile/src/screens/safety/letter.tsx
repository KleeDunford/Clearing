import { letterHelp } from "@clearing/content/help";
import { letterWords as words, safetyWords } from "@clearing/content/safety";
import {
  doLetterStep,
  isBetween,
  journalDateFor,
  lastLetter,
  letterDay,
  letterSteps,
  letterStepsDone,
  letterToAskAbout,
  openLetter,
  roomForLetter,
  safetyOpen,
  saveLetter,
  sayHowItWent,
  settleLetter,
  toldAnotherDay,
  undoLetterStep,
} from "@clearing/core";
import type { Data, Letter, LetterWent } from "@clearing/core";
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
  Screen,
  Sections,
  Sheet,
  T,
  Written,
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
 * two questions again, and ?edit=day the same with the calendar open. ?edit=new is that too, straight
 * from Today, so the letter's page takes its place.
 */
export function LetterScreen() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const router = useRouter();
  const leave = useLeave(PAGE);
  const data = useData();
  const letter = openLetter(data);
  const moved = useMovedBoxes(data);
  /** Just now, on this page: what they said about the day, or that it is settled. */
  const [ended, setEnded] = useState(false);
  const change = edit && letter;
  useChanged(letter ? "letter" : ended ? "ended" : "ask");
  if (ended && !letter) return <Settled onAnother={() => setEnded(false)} />;
  if (!letter || change)
    return (
      <LetterForm
        letter={letter}
        addDay={edit === "day" || edit === "new"}
        onSaved={!change ? undefined : edit === "new" ? () => router.replace(PAGE as Href) : leave}
      />
    );
  return (
    <LetterPage
      // With another day it is another page: it starts at the top, where that day is.
      key={`${letter.from} ${letter.day}`}
      letter={letter}
      moved={moved}
      onSettled={() => setEnded(true)}
    />
  );
}

/** The Maybe boxes that have just gone along with a new day, in a line. Null when none did. */
function useMovedBoxes(data: Data): string | null {
  const [{ before, line }, setSeen] = useState({ before: data, line: null as string | null });
  if (before !== data) {
    const [old, day] = [letterDay(before), letterDay(data)];
    const moved = Object.values(data.maybeBoxes).filter(({ id, revisitOn }) => {
      const was = before.maybeBoxes[id]?.revisitOn;
      return old && day && old !== day && was && was !== revisitOn;
    });
    const names = moved.map((box) => box.label);
    const said = moved[0] && words.movedBoxes(names, moved[0].revisitOn);
    setSeen({ before: data, line: said ?? (old === day ? line : null) });
  }
  return line;
}

function LetterPage({
  letter,
  moved,
  onSettled,
}: {
  letter: Letter;
  moved: string | null;
  onSettled: () => void;
}) {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const heading = useRef<TextInstance>(null);
  /** The sheet for what it names. From its step, saving it is doing the step. */
  const [naming, setNaming] = useState<{ step?: StepNow } | null>(null);
  const { from, about } = letter;
  const day = letterDay(data);
  const asked = letterToAskAbout(data, today);
  const edit = (what: "1" | "day") => () => router.push(`${PAGE}?edit=${what}` as Href);
  const between = isBetween(letter);
  const onTheDay = day === today;
  const settle = () => {
    save(settleLetter);
    onSettled();
  };
  const steps = letterSteps(letter);
  const did = letterStepsDone(letter);
  const stepWords = words.steps(letter, toldAnotherDay(letter));

  return (
    <Screen
      back
      backTo="/safety"
      title={day && !asked ? words.day(from, day, today) : words.name}
      lede={asked || between || onTheDay ? undefined : words.first}
    >
      <Sections>
        {moved ? <T>{moved}</T> : null}
        {asked ? (
          <HowItWent letter={asked} onPassed={onSettled} />
        ) : between ? (
          <Between letter={letter} onNewDay={edit("day")} onSettle={settle} />
        ) : onTheDay ? (
          <Card>
            {about ? <Written>{about}</Written> : null}
            <Button label={words.show} onPress={() => router.push("/safety/send" as Href)} />
          </Card>
        ) : (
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
            after={<AllDone heading={heading} />}
          />
        )}

        <Lines>
          <Opens title={words.time.title}>
            {words.time.body.map((line) => (
              <T key={line}>{line}</T>
            ))}
          </Opens>
          <Opens title={words.who} startOpen={between && letter.went?.at(-1)?.how === "else"}>
            <View style={styles.people}>
              <Resource resource={letterHelp.legal} />
              <Resource resource={letterHelp.counselor} />
            </View>
          </Opens>
          {asked || between || onTheDay ? null : (
            <Opens title={words.step.all(steps.length)}>
              <CheckList label={words.step.all(steps.length)}>
                {steps.map((step, i) => {
                  const on = did.includes(step);
                  const rule = on ? undoLetterStep : doLetterStep;
                  return (
                    <CheckRow
                      key={step}
                      on={on}
                      label={stepWords[step].do}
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
              own={(!onTheDay && about) || undefined}
              onPress={() => setNaming({})}
            />
          ) : null}
          <Line title={safetyWords.title} onPress={() => router.push("/safety")} />
          {day || between ? null : <Line title={words.addDay} onPress={edit("day")} />}
          <Line title={words.change} onPress={edit("1")} />
        </Lines>
        {between ? null : <Button kind="quiet" label={words.settle} onPress={settle} />}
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

/**
 * Every step is done, and there is still time: what is open on the safety list, and with nothing
 * there either, a room. A landlord looks at those too.
 */
function AllDone({ heading }: { heading: RefObject<TextInstance | null> }) {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const next = safetyOpen(data, today).length ? null : roomForLetter(data, today);
  const { room, step } = next ?? {};
  const { rooms } = words;
  return (
    <>
      <T ref={heading} as="heading">
        {words.step.done}
      </T>
      {next ? (
        <>
          <T>{room && step ? rooms.next(room.name, step.text) : rooms.start(room?.name ?? "")}</T>
          <Button
            label={room ? rooms.open : rooms.openAll}
            onPress={() => router.push(room ? `/room/${room.id}` : "/rooms")}
          />
        </>
      ) : (
        <Button label={words.list} onPress={() => router.push("/safety")} />
      )}
    </>
  );
}

/** Its day is over, and there is no new one yet. Nothing about that day is left to do. */
function Between({
  letter: { from, went },
  onNewDay,
  onSettle,
}: {
  letter: Letter;
  onNewDay: () => void;
  onSettle: () => void;
}) {
  const last = went?.at(-1);
  if (!last) return null;
  const { how, day } = last;
  const back = how === "back";
  return (
    <Card>
      <T as="heading">{back ? words.went.back(from) : words.went.was(from, day)}</T>
      {how && how !== "passed" ? <T>{words.went.said[how]}</T> : null}
      <View style={styles.buttons}>
        <Button kind={back ? "primary" : "secondary"} label={words.newDay} onPress={onNewDay} />
        <Button kind={back ? "quiet" : "secondary"} label={words.settle} onPress={onSettle} />
      </View>
    </Card>
  );
}

/** The day after: one question, and it can be skipped. */
function HowItWent({ letter: { from, day }, onPassed }: { letter: Letter; onPassed: () => void }) {
  const [how, setHow] = useState<LetterWent | null>(null);
  const title = words.went.title(from, day!);
  const say = (went: LetterWent | null) => {
    save((d, at) => sayHowItWent(d, went, at));
    if (went === "passed") onPassed();
  };
  return (
    <Card>
      <T as="heading">{title}</T>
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
