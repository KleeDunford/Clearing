import { reflect } from "@clearing/content/reflect";
import { isPlanned, makeId } from "@clearing/core";
import type { WentOut } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useData } from "@/data";
import { now } from "@/services/clock";
import { Things } from "../things";
import type { LookBack } from "../use-look-back";

const words = reflect.wentOut;

export function WentOutStep({ draft, edit }: LookBack) {
  const data = useData();
  return (
    <Things
      things={draft.wentOut}
      onChange={(wentOut) => edit({ wentOut })}
      words={words}
      ways={words.ways}
      wayOf={(thing) => thing.way}
      withWay={(thing, way) => ({ ...thing, way })}
      make={(way): WentOut => ({ id: makeId(now(), randomUUID()), what: "", way, sortId: null })}
      source={(thing) => (thing.sortId ? words.fromSort : null)}
      note={(thing) => (isPlanned(data, thing) ? words.planned : null)}
    />
  );
}
