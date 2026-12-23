import { safetyWords } from "@clearing/content/safety";
import { safetyOf, safetySteps } from "@clearing/core";
import { useRouter } from "expo-router";
import { RowCard } from "@/components";
import { useData } from "@/data";

/** The way to the safety list, always in the same place above the rooms. */
export function SafetyRow() {
  const router = useRouter();
  const data = useData();
  const steps = safetySteps(data);
  const problems = steps.filter((s) => s.state === "problem");
  const open = steps.filter((s) => s.state === "unsure" || s.state === "unanswered").length;
  const { row } = safetyWords;
  const detail = !Object.keys(safetyOf(data).answers).length
    ? row.start
    : problems[0]
      ? row.fix(safetyWords.items[problems[0].item].name, problems.length - 1)
      : open
        ? row.open(open)
        : row.fine;
  return (
    <RowCard
      icon="shield"
      title={safetyWords.title}
      detail={detail}
      onPress={() => router.push("/safety")}
    />
  );
}
