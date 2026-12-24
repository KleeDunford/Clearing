import { onItsLine } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { leavingWords, wayPhrase } from "@clearing/content/sort";
import {
  addDays,
  isOrdered,
  mayHaveLeft,
  openLetter,
  safetyForToday,
  stillLeaving,
} from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { Field, Group, List } from "@/components";
import { useData } from "@/data";
import { linesOf, onLine } from "@/screens/history/facts";
import { stepNow } from "@/screens/safety/step-now";
import { wentOutName } from "../names";
import { SaidLine, ThingLine } from "../thing-line";
import type { LookBack } from "../use-look-back";
import { useWhen } from "../when";
import { Waiting } from "./went-out";

const words = reflect.brief;

/**
 * The whole of a short look-back: what the app knows they did, one line for the rest, what was
 * waiting to leave, and what comes next tomorrow. How the day was, and how they were, is behind it.
 */
export function BriefStep(book: LookBack) {
  const { draft, edit } = book;
  const data = useData();
  const when = useWhen(draft.id);
  const title = words.title(when);
  const said = linesOf(data, draft);
  const { cameIn, arrived = [], wentOut } = draft;
  const some = said.length + cameIn.length + arrived.length + wentOut.length > 0;
  const { ordered, routes, arrived: arrival } = reflect.cameIn;
  const waits = mayHaveLeft(data, draft).length > 0;
  const next = when === "today" ? nextLines(data, addDays(draft.id, 1)) : [];
  return (
    <>
      {some ? (
        <List label={title}>
          {said.map((line) => (
            <SaidLine key={line}>{line}</SaidLine>
          ))}
          {cameIn.map((thing) => (
            <ThingLine
              key={thing.id}
              what={onLine(thing.what)}
              how={isOrdered(data, thing) ? ordered : thing.route ? routes[thing.route] : ""}
              onRemove={() => edit({ cameIn: cameIn.filter((t) => t !== thing) })}
            />
          ))}
          {arrived.map((it) => (
            <ThingLine
              key={it.id}
              what={onLine(it.what)}
              how={arrival.came(when)}
              onRemove={() => edit({ arrived: arrived.filter((a) => a !== it) })}
            />
          ))}
          {wentOut.map((thing) => (
            <ThingLine
              key={thing.id}
              what={onLine(wentOutName(data, thing))}
              how={thing.way ? reflect.wentOut.ways[thing.way] : ""}
              onRemove={() => edit({ wentOut: wentOut.filter((t) => t !== thing) })}
            />
          ))}
        </List>
      ) : null}
      <Waiting {...book} label={reflect.wentOut.title(when)} />
      <Field
        multiline
        asked={!some && !waits}
        label={some || waits ? words.else : title}
        placeholder={words.example}
        value={draft.learned}
        onChangeText={(learned) => edit({ learned })}
      />
      {next.length ? (
        <Group label={words.tomorrow}>
          <List label={words.tomorrow}>
            {next.map(({ what, how }) => (
              <ThingLine key={what} what={what} how={how} />
            ))}
          </List>
        </Group>
      ) : null}
    </>
  );
}

/**
 * The inspection or the court date, the step Today will show them then, for the letter or for their
 * home, and what goes out that day.
 */
function nextLines(data: Data, day: DateKey): { what: string; how: string }[] {
  const safe = safetyForToday(data, day);
  const step = safe?.state === "problem" ? stepNow(data, safe.item) : null;
  const letter = openLetter(data);
  const out = stillLeaving(data).filter(({ plan }) => plan.when === day);
  return [
    ...(letter?.day === day ? [{ what: words.visit(letter.from, day), how: letter.about }] : []),
    ...(step ? [{ what: step.what, how: "" }] : []),
    ...out.map((it) => ({
      what: onItsLine(leavingWords.listed(it)),
      how: it.plan.way ? onItsLine(wayPhrase[it.plan.way]) : "",
    })),
  ];
}
