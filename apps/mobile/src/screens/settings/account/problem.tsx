import { account as words } from "@clearing/content/settings";
import { Notice } from "@/components";
import type { SyncProblem } from "@/services/sync";

const { problems } = words;

/** What to say about each thing that can go wrong. */
export const PROBLEM: Record<Exclude<SyncProblem, "otherAccount">, string> = {
  offline: problems.offline,
  badEmail: words.email.invalid,
  badCode: problems.wrongCode,
  tooManyTries: problems.tooMany,
  signedOut: problems.signedOut,
  updateApp: problems.newerVersion,
  full: problems.full,
  server: problems.unknown,
};

export function Problem({ problem }: { problem: SyncProblem }) {
  if (problem === "otherAccount") return null;
  return <Notice kind="problem">{PROBLEM[problem]}</Notice>;
}
