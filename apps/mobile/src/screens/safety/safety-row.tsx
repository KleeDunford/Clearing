import { safetyWords } from "@clearing/content/safety";
import { safetyOf, safetyOpen, safetySteps } from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useRouter } from "expo-router";
import { LinkRow } from "@/components";
import { useData, useToday } from "@/data";

const { row } = safetyWords;

/** The way to the safety list, above the rooms, or under the first thing to do when there are none. */
export function SafetyRow() {
  const router = useRouter();
  const data = useData();
  const open = safetyOpen(data, useToday()).filter((s) => s.item !== "housing");
  const having = (state: string) => open.filter((s) => s.state === state).map((s) => s.item);
  const unasked = safetySteps(data)
    .filter((s) => s.state === "unanswered" && s.item !== "housing")
    .map((s) => s.item);
  const { housing, ...places } = safetyOf(data).answers;
  const lines: [readonly SafetyItem[], (first: SafetyItem, more: number) => string][] = [
    [having("problem"), row.fix],
    [having("unsure"), row.unsure],
    [unasked, row.unasked],
  ];
  const [items = [], say = row.fix] = lines.find(([some]) => some.length) ?? [];
  const detail = !Object.keys(places).length
    ? row.start
    : items[0]
      ? say(items[0], items.length - 1)
      : housing === "problem"
        ? row.letter
        : row.fine;
  return (
    <LinkRow
      boxed
      spot="alarm"
      title={safetyWords.title}
      detail={detail}
      onPress={() => router.push("/safety")}
    />
  );
}
