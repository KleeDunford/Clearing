/** The pages behind the lines on Help, by the name in their address: /help?need=housing. */
import { help } from "@clearing/content/help";
import type { HelpList, HelpResource, HelpSectionId } from "@clearing/content/help";

export interface HelpPage {
  title: string;
  intro: string;
  tips?: string[];
  resources: HelpResource[];
  more?: HelpList[];
}

/** These two are on the first screen itself, always open. */
export const OPEN: readonly HelpSectionId[] = ["danger", "hardTime"];

export type PageId = Exclude<HelpSectionId, "danger" | "hardTime"> | "animals" | "elsewhere";

const section = (id: HelpSectionId): HelpPage => help.sections.find((s) => s.id === id)!;

/** In the order they are listed. */
export const PAGES: Record<PageId, HelpPage> = {
  home: section("home"),
  housing: section("housing"),
  person: section("person"),
  family: section("family"),
  animals: help.animals,
  elsewhere: help.outsideUS,
};

export const isPage = (id: unknown): id is PageId =>
  typeof id === "string" && Object.keys(PAGES).includes(id);
