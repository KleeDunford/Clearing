import { Redirect, useLocalSearchParams } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { store } from "@/data";
import { FrontPage } from "./front-page";
import { MemoryForm } from "./memory-form";
import { PartPage } from "./part-page";
import { isPart, pageOf } from "./parts";
import type { OwnPart } from "./parts";
import { WordsForm } from "./words-form";

interface Params {
  part?: string;
  entry?: string;
  about?: string;
}

/**
 * /notebook, a tab: the first page. The parts used to be on this address too (/notebook?part=rule),
 * and a link kept from then still opens them.
 */
export function NotebookTab() {
  const { part, entry, about } = useLocalSearchParams() as Params;
  if (!isPart(part)) return <FrontPage />;
  const rest = new URLSearchParams({ ...(entry && { entry }), ...(about && { about }) }).toString();
  return <Redirect href={`${pageOf(part)}${rest && `?${rest}`}` as Href} />;
}

/**
 * /notebook/memories (or reframe, rule, thankYous) is one part of it, and `?entry=new` or
 * `?entry=<id>` the page to write on. `&about=weekday-6` gives a new rule ideas for what Patterns
 * found. Each is a page of its own to the phone, so its back button works as it does everywhere else.
 */
export function NotebookScreen() {
  const { part, entry, about } = useLocalSearchParams() as Params;
  if (!isPart(part)) return <Redirect href="/notebook" />;
  if (!entry || part === "thankYous") return <PartPage part={part} />;
  return <Entry key={entry} part={part} id={entry} about={about} />;
}

/** A link to an entry that was taken out, or is on another device, opens the pages instead. */
function Entry({ part, id, about }: { part: OwnPart; id: string; about?: string }) {
  const [known] = useState(() => {
    const { memories, ownWords } = store.getData();
    return id === "new" || id in (part === "memories" ? memories : ownWords);
  });
  if (!known) return <PartPage part={part} />;
  return part === "memories" ? (
    <MemoryForm id={id} />
  ) : (
    <WordsForm id={id} kind={part} about={about} />
  );
}
