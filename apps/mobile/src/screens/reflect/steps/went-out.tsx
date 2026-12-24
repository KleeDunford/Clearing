import { reflect } from "@clearing/content/reflect";
import { isPlanned, makeId, pileOf } from "@clearing/core";
import type { WentOut } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useData } from "@/data";
import { now } from "@/services/clock";
import { wentOutName } from "../names";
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
      noMore="others"
      nameOf={(thing) => wentOutName(data, thing)}
      source={(thing) => (thing.sortId && !pileOf(data, thing) ? words.fromSort : null)}
      note={(thing) => (isPlanned(data, thing) ? words.planned : null)}
    />
  );
}
