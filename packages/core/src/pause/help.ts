/**
 * What stands over the three choices: their own words, and what they said a moment ago. Codes and
 * words of theirs here; the sentences are in content. Two at most, and never a reason of the app's.
 */
import { list } from "../data";
import { ownEvidence, ruleFor } from "../reframes";
import { hopeOf } from "../roadmap/hope";
import type { Evidence } from "../reframes";
import type { Data, DateKey, Id, PauseAnswer } from "../types";
import { answersOf } from "./answers";
import { choseBefore, pauseVerdict } from "./index";
import type { PauseDraft } from "./index";
import { isOnline, routeOf } from "./places";

export type PauseHelp =
  /** A rule they made for themselves. */
  | { kind: "rule"; id: Id; text: string }
  /** What they answered about its place. `spot` is empty when they didn't name one. */
  | { kind: "spot"; answer: PauseAnswer; spot: string }
  /** They said it is to replace something they lost. */
  | { kind: "lost" }
  /** What the room is for that it would stand in. */
  | { kind: "purpose"; roomId: Id; room: string; text: string }
  /** What they would like to be able to do at home. */
  | { kind: "hope"; text: string }
  /** What an earlier one showed. */
  | { kind: "before"; evidence: Evidence };

const MOST = 2;

export function pauseHelp(data: Data, draft: PauseDraft, today: DateKey): PauseHelp[] {
  // A trip is over by then.
  if (draft.length === "trip") return [];
  // Back at the choice, their rule still holds. The rest they have read, and two glasses show more.
  const again = choseBefore(draft);
  const place = draft.place ?? (isOnline(data, draft) ? "online" : null);
  const last = list(data, "pauses")
    .filter((p) => p.id !== draft.id)
    .at(-1);
  const where = place && { place, route: routeOf({ ...draft, place }) };
  const rule = ruleFor(data, "pause", where, last?.createdAt);
  const { whereLive, replacesLost } = answersOf(draft);
  // Said back below only while the page doesn't list their answers.
  const told = !!pauseVerdict(draft);
  // It stands in for something they lost. Nothing but a rule of their own is set against that.
  const lost = replacesLost === "yes";
  // The page that asked whether it helps had it on it.
  const purpose = draft.trail.includes("helpsGoal") ? null : purposeWhere(data, draft.homeSpot);
  const hope = hopeOf(data);
  const before = ownEvidence(data, today, "pause").find(
    (e) => e.kind === "pullShrank" || e.kind === "leftBehind",
  );
  const all: (PauseHelp | false | null | undefined)[] = [
    rule && { kind: "rule", id: rule.id, text: rule.text },
    ...(again
      ? []
      : [
          !lost && (purpose ?? (hope !== "" && { kind: "hope" as const, text: hope })),
          lost && !told && { kind: "lost" as const },
          !lost &&
            !told &&
            whereLive && {
              kind: "spot" as const,
              answer: whereLive,
              spot: draft.homeSpot.trim(),
            },
          !lost && before && { kind: "before" as const, evidence: before },
        ]),
  ];
  return all.filter((h) => !!h).slice(0, MOST);
}

/** What they want the room for that they named: "kitchen shelf, left side" is in the kitchen. */
function purposeWhere(data: Data, spot: string): PauseHelp | null {
  const words = (text: string) =>
    ` ${
      text
        .toLowerCase()
        .match(/[\p{L}\p{N}]+/gu)
        ?.join(" ") ?? ""
    } `;
  const said = words(spot);
  const room = list(data, "rooms").find(
    (r) => !r.archived && r.purpose.trim() && r.name.trim() && said.includes(words(r.name)),
  );
  return room
    ? { kind: "purpose", roomId: room.id, room: room.name.trim(), text: room.purpose.trim() }
    : null;
}
