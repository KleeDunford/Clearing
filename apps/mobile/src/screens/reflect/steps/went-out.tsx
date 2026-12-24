import { kitWords } from "@clearing/content/kit";
import { reflect } from "@clearing/content/reflect";
import { makeId, mayHaveLeft } from "@clearing/core";
import type { WentOut } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { AddPills, Button, Group, say } from "@/components";
import { useData } from "@/data";
import { onLine } from "@/screens/history/facts";
import { now } from "@/services/clock";
import { wentOutName } from "../names";
import { Things } from "../things";
import type { LookBack } from "../use-look-back";

const words = reflect.wentOut;

export function WentOutStep(book: LookBack) {
  const { draft, edit } = book;
  const data = useData();
  const waits = mayHaveLeft(data, draft).length > 0;
  return (
    <Things
      things={draft.wentOut}
      onChange={(wentOut) => edit({ wentOut })}
      words={waits ? { ...words, add: words.addElse } : words}
      ways={words.ways}
      wayOf={(thing) => thing.way}
      withWay={(thing, way) => ({ ...thing, way })}
      make={(way): WentOut => ({ id: makeId(now(), randomUUID()), what: "", way, sortId: null })}
      noMore="others"
      nameOf={(thing) => wentOutName(data, thing)}
      source={(thing) => (fromTools(thing) && !thing.way && !thing.what ? words.fromEarlier : null)}
      above={waits ? <Waiting {...book} label={words.waiting} /> : null}
    />
  );
}
/** The app wrote the line, from something they had told it. Their own have no name of a tool in them. */
const fromTools = ({ id }: WentOut) => id.includes(":");

/** More than this many at once is a pile of its own. The first to go come first. */
const FEW = 5;

/**
 * What they decided to let go and nobody has said is gone, to put on the list with one press. That
 * answers "Is it gone?" on Today as well, with this day's date.
 */
export function Waiting({ draft, edit, label }: LookBack & { label: string }) {
  const data = useData();
  const [all, setAll] = useState(false);
  const waiting = mayHaveLeft(data, draft);
  const shown = all ? waiting : waiting.slice(0, FEW);
  const nameOf = (id: string) =>
    onLine(
      wentOutName(
        data,
        waiting.find((w) => w.id === id)!,
      ),
    );
  if (!waiting.length) return null;
  return (
    <Group label={label}>
      <AddPills
        label={label}
        options={shown.map(({ id }) => ({ value: id, label: nameOf(id) }))}
        onAdd={(id) => {
          say(kitWords.added(nameOf(id)));
          edit({ wentOut: [...draft.wentOut, waiting.find((w) => w.id === id)!] });
        }}
      />
      {shown.length < waiting.length ? (
        <Button
          kind="quiet"
          label={words.waitingMore}
          onPress={() => setAll(true)}
          style={{ alignSelf: "flex-start", paddingHorizontal: 0 }}
        />
      ) : null}
    </Group>
  );
}
