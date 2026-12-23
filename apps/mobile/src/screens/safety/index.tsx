import { SAFETY_ITEMS, safetyOf } from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useLocalSearchParams } from "expo-router";
import { useData } from "@/data";
import { SafetyIntro } from "./intro";
import { SafetyItemPage } from "./item-page";
import { SafetyList } from "./list";
import { SafetyQuestions } from "./questions";

const isItem = (value: unknown): value is SafetyItem => SAFETY_ITEMS.includes(value as SafetyItem);

/**
 * /safety is the list, or a word of welcome before the first answer. ?ask=all, ?ask=rest and
 * ?ask=<item> ask questions; ?item=<item> is one thing on the list. Each is a page of its own, so
 * the phone's back button and a browser's lead back to the list.
 */
export function SafetyScreen() {
  const { ask, item } = useLocalSearchParams<{ ask?: string; item?: string }>();
  const { answers } = safetyOf(useData());
  if (ask) return <SafetyQuestions which={isItem(ask) || ask === "rest" ? ask : "all"} />;
  if (isItem(item)) return <SafetyItemPage key={item} item={item} />;
  return Object.keys(answers).length ? <SafetyList /> : <SafetyIntro />;
}
