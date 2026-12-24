import { kitWords } from "@clearing/content/kit";
import { reflect } from "@clearing/content/reflect";
import { isOrdered, leftThere, makeId, mayHaveArrived, stillWaiting } from "@clearing/core";
import type { CameIn, ReflectionDraft } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { say } from "@/components";
import { useData } from "@/data";
import { onLine } from "@/screens/history/facts";
import { now } from "@/services/clock";
import { ThingLine } from "../thing-line";
import { Things } from "../things";
import type { LookBack } from "../use-look-back";
import { useWhen } from "../when";

const words = reflect.cameIn;

/** Things they wanted that day and left where they were, or are still waiting to decide about. */
export function useLeft(draft: ReflectionDraft) {
  const data = useData();
  const { known, others } = leftThere(data, draft);
  const waiting = stillWaiting(data, draft.id);
  return { known, others, waiting, some: known.length + others + waiting.length > 0 };
}

/**
 * What came in: what the app knows is there already. What was ordered before is offered by its name,
 * and something they left where it was is one more thing to add, that nothing more is asked about.
 */
export function CameInStep({ draft, edit }: LookBack) {
  const data = useData();
  const when = useWhen(draft.id);
  const left = useLeft(draft);
  const { arrived = [], urgesRidden } = draft;
  const came = words.arrived.came(when);
  return (
    <Things
      things={draft.cameIn}
      onChange={(cameIn) => edit({ cameIn })}
      words={words}
      ways={words.routes}
      wayOf={(thing) => thing.route}
      withWay={(thing, route) => ({ ...thing, route })}
      make={(route): CameIn => ({
        id: makeId(now(), randomUUID()),
        what: "",
        route,
        pauseId: null,
      })}
      source={(thing) => (thing.pauseId ? words.fromEarlier : null)}
      known={(thing) => (isOrdered(data, thing) ? words.ordered : null)}
      offers={mayHaveArrived(data, draft).map((it) => {
        const label = words.arrived.add(onLine(it.what), when);
        return {
          key: it.id,
          label,
          onAdd: () => {
            edit({ arrived: [...arrived, it] });
            say(kitWords.added(label));
          },
        };
      })}
      also={{
        key: "left",
        label: words.left.add,
        onAdd: () => {
          edit({ urgesRidden: urgesRidden + 1 });
          say(kitWords.added(words.left.left));
        },
      }}
      more={[
        ...arrived.map(({ id, what }) => (
          <ThingLine
            key={id}
            what={onLine(what)}
            how={came}
            onRemove={() => {
              edit({ arrived: arrived.filter((a) => a.id !== id) });
              say(reflect.removed(onLine(what)));
            }}
          />
        )),
        ...left.known.map((p) => (
          <ThingLine key={p.id} what={onLine(p.item)} how={words.left.left} />
        )),
        ...left.waiting.map((p) => (
          <ThingLine key={p.id} what={onLine(p.item)} how={words.left.waiting} />
        )),
        ...Array.from({ length: left.others }, (_, i) => (
          <ThingLine
            key={`left${i}`}
            what={reflect.unnamed}
            how={words.left.left}
            onRemove={() => {
              edit({ urgesRidden: urgesRidden - 1 });
              say(reflect.removed(reflect.unnamed));
            }}
          />
        )),
      ]}
    />
  );
}
