/** A row has the name of the page it opens, so nobody has to wonder if they took a wrong turn. */
import { tools } from ".";
import { checkInWords } from "../check-in";
import { help } from "../help";
import { history } from "../history";
import { maybeWords } from "../maybe";
import { notebookWords } from "../notebook";
import { onramp } from "../onramp";
import { patternWords } from "../patterns";
import { pauseWords, waitingWords } from "../pause";
import { reframeWords } from "../reframes";
import { roomWords } from "../rooms";
import { safetyWords } from "../safety";
import { share } from "../share";
import { sortWords } from "../sort";
import { supporterSay, supporterToday } from "../supporter";
import { today } from "../today";

/** Every title a page can open with. */
const titles: Record<string, string[]> = {
  "/pause": [pauseWords.start.title],
  "/reframes": [reframeWords.title],
  "/pause/waiting": [waitingWords.title],
  "/maybe": [maybeWords.title],
  "/roadmap": [onramp.roadmap.title],
  "/history": [history.title],
  "/notebook": [notebookWords.title],
  "/patterns": [patternWords.title],
  "/check-in": [checkInWords.title, checkInWords.intro.title],
  "/rooms": [roomWords.title],
  "/safety": [safetyWords.title, safetyWords.intro.title, safetyWords.list.title],
  "/share": [share.title],
  "/help": [help.title],
};
/** These two open on their first question, so there is no title to match. */
const QUESTIONS = ["/sort", "/reflect/today"];

const rows = tools.groups.flatMap((group) => group.links);

test("every row on All tools has the name of the page it opens", () => {
  expect(rows.map((row) => row.route).sort()).toEqual(
    [...Object.keys(titles), ...QUESTIONS].sort(),
  );
  for (const { route, title } of rows)
    for (const name of titles[route] ?? []) expect({ route, name }).toEqual({ route, name: title });
});

test("the same goes for the rows outside All tools", () => {
  const { tempted, sort, stuck } = today.helpNow.items;
  const named = (route: string) => rows.find((row) => row.route === route)?.title;
  expect([tempted.title, sort.title, stuck.title]).toEqual(
    ["/pause", "/sort", "/reframes"].map(named),
  );
  expect(sortWords.sorting.stuck).toBe(reframeWords.title);
  expect(checkInWords.due.title).toBe(checkInWords.title);
  expect(today.action({ kind: "checkIn", route: "/check-in" }).title).toBe(checkInWords.title);
  expect(today.help).toBe(help.title);
  expect(supporterToday.help.title).toBe(help.title);
  expect(supporterToday.say.title).toBe(supporterSay.title);
});
