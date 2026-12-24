/** The pages behind the lines on Help, by the name in their address: /help?need=housing. */
import { animalsFor, help, helpFor, helpScreen } from "@clearing/content/help";
import type { HelpSection, HelpSectionId } from "@clearing/content/help";
import { letterWords } from "@clearing/content/safety";
import { profileOf } from "@clearing/core";
import type { Audience } from "@clearing/core";
import { useData } from "@/data";

export type HelpPage = Omit<HelpSection, "id" | "short">;

/** These two are on the first screen itself, always open. */
type OpenId = "danger" | "hardTime";
export type PageId = Exclude<HelpSectionId, OpenId> | "animals" | "elsewhere";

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
  urgent: HelpSection[];
  /** The lines on the list, in order, with what is behind each. */
  list: HelpLine[];
  /** Undefined for a name that isn't a page. */
  page: (id: unknown) => HelpPage | undefined;
}

const isOpen = (id: HelpSectionId): id is OpenId => id === "danger" || id === "hardTime";

export function pagesFor(audience: Audience): HelpPages {
  const supporter = audience === "supporter";
  const sections = helpFor(audience);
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
          : all.find((s) => s.id === id && !isOpen(s.id)),
  };
}

export const useHelpPages = () => pagesFor(profileOf(useData()).audience);
