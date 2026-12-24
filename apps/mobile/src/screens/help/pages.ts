/** The pages behind the lines on Help, by the name in their address: /help?need=housing. */
import { animalsFor, help, helpFor, helpScreen } from "@clearing/content/help";
import type { HelpSection, HelpSectionId } from "@clearing/content/help";
import { letterWords } from "@clearing/content/safety";
import { profileOf } from "@clearing/core";
import type { Audience } from "@clearing/core";
import { livesTogether } from "@clearing/core/share";
import { useData } from "@/data";

export type HelpPage = Omit<HelpSection, "id" | "short">;

/** These two are on the first screen itself, always open. */
type OpenId = "danger" | "hardTime";
export type PageId = Exclude<HelpSectionId, OpenId> | "animals" | "elsewhere";
/** After a fight. For somebody who may have left since, the number for the other town is one more. */
const hurtFor = (elsewhere: boolean): HelpPage =>
  elsewhere ? { ...help.hurt, onward: "far" } : help.hurt;

export interface HelpLine {
  id: PageId | "letter";
  title: string;
  detail?: string;
  /** For the one that isn't a page of Help. */
  route?: string;
}

export interface HelpPages {
  /** Whether they are here for someone else. */
  supporter: boolean;
  /** The other person may be somewhere else, where 911 would not reach. */
  elsewhere: boolean;
  urgent: HelpSection[];
  /** The lines on the list, in order, with what is behind each. */
  list: HelpLine[];
  /** Undefined for a name that isn't a page. */
  page: (id: unknown) => HelpPage | undefined;
}

const isOpen = (id: HelpSectionId): id is OpenId => id === "danger" || id === "hardTime";

export function pagesFor(audience: Audience, together = false): HelpPages {
  const supporter = audience === "supporter";
  const sections = helpFor(audience, together);
  const rows: Partial<Record<PageId, string>> = {
    ...helpScreen.rows,
    ...(supporter && helpScreen.supporterRows),
  };
  const animals = animalsFor(audience);
  // Their own letter has a page that keeps it. It stands with the housing it is about.
  const letter: HelpLine = {
    id: "letter",
    title: letterWords.title,
    detail: letterWords.row,
    route: "/safety/letter",
  };
  // A link can name a page that is only on the other list.
  const all = [...sections, ...help.sections, ...helpFor("supporter")];
  return {
    supporter,
    elsewhere: supporter && !together,
    urgent: sections.filter((s) => isOpen(s.id)),
    list: [
      ...sections.flatMap(({ id, title }): HelpLine[] =>
        isOpen(id) || (id === "therapist" && !supporter)
          ? []
          : [...(id === "housing" && !supporter ? [letter] : []), { id, title, detail: rows[id] }],
      ),
      { id: "animals", title: animals.title, detail: rows.animals },
    ],
    page: (id) =>
      id === "animals"
        ? animals
        : id === "elsewhere"
          ? help.outsideUS
          : id === "hurt"
            ? hurtFor(supporter && !together)
            : all.find((s) => s.id === id && !isOpen(s.id)),
  };
}

export const useHelpPages = () => {
  const data = useData();
  return pagesFor(profileOf(data).audience, livesTogether(data));
};
