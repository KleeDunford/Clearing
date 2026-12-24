import { settingsOf } from "@clearing/core";
import type { Audience } from "@clearing/core";
import { changePart } from "@clearing/core/share";
import { LinkRow } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData } from "@/data";
import { useTheirWords } from "@/screens/share/words";
import { now } from "@/services/clock";
import { useRowArt } from "./fit";

/**
 * The other part has something for today: one row that says so, and leads across. It never says what
 * it is. `helping` is on the person's own Today, and `own` on that of somebody who helps.
 */
export function AcrossRow({ to }: { to: "own" | "helping" }) {
  const { discreet } = settingsOf(useData());
  const { title, detail } = useTheirWords().today.across.due[to];
  // As large as the drawings of the rows it stands with.
  const size = useRowArt();
  const art = to === "own" ? { spot: "gate" as const } : { art: <Spot name="gate" size={size} /> };
  const part: Audience = to === "own" ? "me" : "supporter";
  return (
    <LinkRow
      first
      {...art}
      title={title}
      detail={discreet ? undefined : detail}
      onPress={() => void commit(changePart(store.getData(), part, now()))}
    />
  );
}
