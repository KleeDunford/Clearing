import { kitWords } from "@clearing/content/kit";
import { reflect } from "@clearing/content/reflect";
import { leftThere, makeId, stillWaiting } from "@clearing/core";
import type { CameIn } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { AddPills, Group, List, say } from "@/components";
import { useData } from "@/data";
import { onLine } from "@/screens/history/facts";
import { now } from "@/services/clock";
import { ThingLine } from "../thing-line";
import { Things } from "../things";
import type { LookBack } from "../use-look-back";

const words = reflect.cameIn;

export function CameInStep(book: LookBack) {
  const { draft, edit } = book;
  return (
    <>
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
      />
      <LeftThere {...book} />
    </>
  );
}

/**
 * Things they wanted and left where they were, or are still waiting to decide about. What they told
 * the app that day is there already. The question has no answer until they give one.
 */
function LeftThere({ draft, edit }: LookBack) {
  const data = useData();
  const { known, others } = leftThere(data, draft);
  const waiting = stillWaiting(data, draft.id);
  const { urgesRidden } = draft;
  const { label, add, addMore, left, waiting: waits } = words.left;
  const some = known.length + waiting.length + others > 0;
  return (
    <Group label={label}>
      {some ? (
        <List label={label}>
          {known.map((p) => (
            <ThingLine key={p.id} what={onLine(p.item)} how={left} />
          ))}
          {waiting.map((p) => (
            <ThingLine key={p.id} what={onLine(p.item)} how={waits} />
          ))}
          {Array.from({ length: others }, (_, i) => (
            <ThingLine
              key={i}
              what={reflect.unnamed}
              how={left}
              onRemove={() => {
                edit({ urgesRidden: urgesRidden - 1 });
                say(reflect.removed(reflect.unnamed));
              }}
            />
          ))}
        </List>
      ) : null}
      <AddPills
        label={label}
        options={[{ value: "left", label: some ? addMore : add }]}
        onAdd={() => {
          edit({ urgesRidden: urgesRidden + 1 });
          say(kitWords.added(left));
        }}
      />
    </Group>
  );
}
