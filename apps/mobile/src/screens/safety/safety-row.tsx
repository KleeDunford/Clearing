import { safetyWords } from "@clearing/content/safety";
import { safetyOf, safetySteps } from "@clearing/core";
import { useRouter } from "expo-router";
import { LinkRow } from "@/components";
import { useData } from "@/data";

/** The way to the safety list, above the rooms, or under the first thing to do when there are none. */
export function SafetyRow() {
  const router = useRouter();
  const data = useData();
  const steps = safetySteps(data);
  const problems = steps.filter((s) => s.state === "problem");
  const unsure = steps.filter((s) => s.state === "unsure").length;
  const { row } = safetyWords;
  const detail = !Object.keys(safetyOf(data).answers).length
    ? row.start
    : problems[0]
      ? row.fix(safetyWords.items[problems[0].item].name, problems.length - 1)
      : unsure
        ? row.unsure(unsure)
        : steps.some((s) => s.state === "unanswered")
          ? row.soFar
          : row.fine;
  return (
    <LinkRow
      boxed
      spot="nightLight"
      title={safetyWords.title}
      detail={detail}
      onPress={() => router.push("/safety")}
    />
  );
}
