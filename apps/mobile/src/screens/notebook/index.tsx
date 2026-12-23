import { useLocalSearchParams } from "expo-router";
import { FrontPage } from "./front-page";
import { MemoryForm } from "./memory-form";
import { PartPage } from "./part-page";
import { isPart } from "./parts";
import { WordsForm } from "./words-form";

/**
 * /notebook is the first page, with a little of everything. `?part=memories|reframe|rule|thankYous`
 * is one part of it, and `&entry=new` or `&entry=<id>` the page to write on. Each is a page of its
 * own to the phone, so its back button works as it does everywhere else.
 */
export function NotebookScreen() {
  const { part, entry } = useLocalSearchParams<{ part?: string; entry?: string }>();
  if (!isPart(part)) return <FrontPage />;
  if (!entry || part === "thankYous") return <PartPage part={part} />;
  return part === "memories" ? <MemoryForm id={entry} /> : <WordsForm id={entry} kind={part} />;
}
