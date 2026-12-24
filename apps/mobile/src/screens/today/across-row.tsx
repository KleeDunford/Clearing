import { settingsOf } from "@clearing/core";
import type { Audience } from "@clearing/core";
import { changePart } from "@clearing/core/share";
import { LinkRow } from "@/components";
import { commit, store, useData } from "@/data";
import { useTheirWords } from "@/screens/share/words";
import { now } from "@/services/clock";

/**
 * The other part has something for today: one row that says so, and leads across. It never says what
 * it is. `helping` is on the person's own Today, and `own` on that of somebody who helps.
 */
export function AcrossRow({ to }: { to: "own" | "helping" }) {
  const { discreet } = settingsOf(useData());
  const { title, detail } = useTheirWords().today.across.due[to];
  const part: Audience = to === "own" ? "me" : "supporter";
  return (
    <LinkRow
      first
      spot="gate"
      title={title}
      detail={discreet ? undefined : detail}
      onPress={() => void commit(changePart(store.getData(), part, now()))}
    />
  );
}
