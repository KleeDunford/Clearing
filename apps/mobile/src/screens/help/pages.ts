/** The pages behind the lines on Help, by the name in their address: /help?need=housing. */
import { animalsFor, help, helpFor, helpScreen } from "@clearing/content/help";
import type { HelpSection, HelpSectionId } from "@clearing/content/help";
import { profileOf } from "@clearing/core";
import type { Audience } from "@clearing/core";
import { livesTogether } from "@clearing/core/share";
import { useData } from "@/data";

export type HelpPage = Omit<HelpSection, "id" | "short">;

/** These two are on the first screen itself, always open. */
type OpenId = "danger" | "hardTime";
export type PageId = Exclude<HelpSectionId, OpenId> | "animals" | "elsewhere";

export interface HelpPages {
  /** Whether they are here for someone else. */
  supporter: boolean;
  /** The other person may be somewhere else, where 911 would not reach. */
  elsewhere: boolean;
  urgent: HelpSection[];
  /** The pages on the list, in order, with what is behind each. */
  list: { id: PageId; title: string; detail?: string }[];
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
  // A link can name a page that is only on the other list.
  const all = [...sections, ...help.sections, ...helpFor("supporter")];
  return {
    supporter,
    elsewhere: supporter && !together,
    urgent: sections.filter((s) => isOpen(s.id)),
    list: [
      ...sections.flatMap(({ id, title }) => (isOpen(id) ? [] : [{ id, title }])),
      { id: "animals" as const, title: animals.title },
    ].map((line) => ({ ...line, detail: rows[line.id] })),
    page: (id) =>
      id === "animals"
        ? animals
        : id === "elsewhere"
          ? help.outsideUS
          : all.find((s) => s.id === id && !isOpen(s.id)),
  };
}

export const useHelpPages = () => {
  const data = useData();
  return pagesFor(profileOf(data).audience, livesTogether(data));
};
