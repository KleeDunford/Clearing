import { COURSE_DAYS } from "@clearing/content/course";
import { kitWords } from "@clearing/content/kit";
import { learnWords, lessonWords } from "@clearing/content/learn";
import { roomWords } from "@clearing/content/rooms";
import {
  addRoom,
  answerSafety,
  newPauseDraft,
  patchMain,
  profileOf,
  roomInFocus,
  safetyOf,
  saveCard,
  savePause,
} from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { changed, setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { CourseDayScreen } from "./index";

// The root layout tells the guard when the page changes. Here, going back does.
const mockRouter = {
  back: jest.fn(() => changed()),
  canGoBack: () => true,
  push: jest.fn(),
  replace: jest.fn(),
};
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

/** Two quick taps, as an unsteady hand gives them, then a rest. */
const press = async (name: string, role: "button" | "radio" = "button") => {
  await fireEvent.press(screen.getByRole(role, { name }));
  const again = screen.queryByRole(role, { name });
  if (again) await fireEvent.press(again);
  await act(async () => jest.advanceTimersByTime(1000));
};
/** One tap on an answer. A second one would take it back. */
const pick = async (name: string, role: "radio" | "checkbox" = "radio") => {
  await fireEvent.press(screen.getByRole(role, { name }));
  await act(async () => jest.advanceTimersByTime(1000));
};
const tick = (name: string) => pick(name, "checkbox");
const saved = (id: string) => store.getData().course[id];
const startsWith = (words: string) => new RegExp(`^${words.replace(/[?.]/g, "\\$&")}`);
/** The title is heard first, and then which lesson and which card it is. */
const titled = (title: string) =>
  expect(screen.getByRole("header", { name: startsWith(title) })).toBeTruthy();
/** A lesson, opened at the card that has this question. */
const openAt = async (id: string, question: string) => {
  const day = COURSE_DAYS[id]!;
  const at = day.cards.findIndex((c) => c.blocks.some((b) => "id" in b && b.id === question));
  await store.commit(saveCard(store.getData(), day, at, {}, Date.now()));
  await render(<CourseDayScreen id={id} />);
  return day.cards[at]!.blocks.find((b) => "id" in b && b.id === question)!;
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date("2027-01-05T10:00:00") });
  jest.clearAllMocks();
  setDoubleTap(450);
  await store.erase();
});
afterEach(() => {
  setDoubleTap(0);
  jest.useRealTimers();
});

it("goes from card to card without needing answers, and finishes once", async () => {
  const { cards, closing, title, minutes } = COURSE_DAYS["me-1"]!;
  const { unmount } = await render(<CourseDayScreen id="me-1" />);
  // It says how long it takes on every card, and once that any of them is a good place to stop.
  expect(screen.getByText(title)).toBeTruthy();
  expect(screen.getByText(lessonWords.stop(minutes))).toBeTruthy();
  await press(cards[0]!.button);
  expect(screen.queryByText(lessonWords.stop(minutes))).toBeNull();
  expect(screen.getByText(/minutes left$/)).toBeTruthy();
  await press(cards[1]!.button);
  titled(cards[2]!.title);

  // Closed and opened again: the same card.
  await unmount();
  const again = await render(<CourseDayScreen id="me-1" />);
  for (const [i, card] of [...cards.entries()].slice(2)) {
    titled(card.title);
    expect(saved("me-1")?.cardIndex).toBe(i);
    await press(card.button);
  }
  titled(learnWords.tomorrow.title);
  expect(screen.getByText(closing)).toBeTruthy();
  const finished = saved("me-1");
  expect(finished?.completedAt).toBeTruthy();
  expect(finished?.answers).toEqual({});
  expect(mockRouter.back).not.toHaveBeenCalled();

  // Read again: from the start, and nothing is written.
  await again.unmount();
  await render(<CourseDayScreen id="me-1" />);
  for (const card of cards) await press(card.button);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  expect(saved("me-1")).toBe(finished);
});

it("lets a thing change piles until the next one comes", async () => {
  const day = COURSE_DAYS["me-5"]!;
  const at = day.cards.findIndex((c) => c.blocks.some((b) => b.type === "sortGame"));
  const game = day.cards[at]!.blocks.find((b) => b.type === "sortGame")!;
  await store.commit(saveCard(store.getData(), day, at, {}, Date.now()));
  await render(<CourseDayScreen id="me-5" />);
  const [first, second] = game.piles as [string, string];

  await press(first, "radio");
  expect(screen.getByText(game.things[0]!.note)).toBeTruthy();
  await press(second, "radio");
  await press(lessonWords.game.next);
  expect(screen.getByText(game.things[1]!.name)).toBeTruthy();
  expect(saved("me-5")?.answers[game.id]).toEqual([second]);

  await press(lessonWords.game.skip);
  titled(day.cards[at + 1]!.title);
});

it("opens a lesson from the end of the list on the first day", async () => {
  await render(<CourseDayScreen id="me-9" />);
  titled(COURSE_DAYS["me-9"]!.cards[0]!.title);
});

it("shows what they said before, and saves a new answer where it belongs", async () => {
  await store.commit([
    patchMain(store.getData(), "profile", { why: "Supper at the table" }, Date.now()),
  ]);
  const block = await openAt("me-2", "why");
  if (block.type !== "write") throw new Error("Not a question to write on");
  expect(screen.getByText(block.again!)).toBeTruthy();
  expect(screen.getByText("Supper at the table")).toBeTruthy();
  expect(screen.queryByLabelText(block.label)).toBeNull();

  // The way to change it has ready ones to tap and a line to write on.
  await press(lessonWords.known.change);
  expect(screen.getByRole("radio", { name: block.ideas![0]! })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(lessonWords.own), "Cards with Dot");
  await act(async () => jest.advanceTimersByTime(1000));
  expect(profileOf(store.getData()).why).toBe("Cards with Dot");
});

it("offers the room they have, then the others by name", async () => {
  const now = Date.now();
  const room = (id: string, kind: "garage" | "kitchen", name: string) =>
    addRoom(store.getData(), { id, kind, name, purpose: "" }, now);
  await store.commit(room("r1", "garage", "The shop"));
  await store.commit(room("r2", "kitchen", "Kitchen"));
  await store.commit([patchMain(store.getData(), "profile", { firstRoomId: "r1" }, now)]);
  await openAt("me-2", "room");
  expect(screen.getByText("The shop")).toBeTruthy();
  expect(screen.queryByRole("radio", { name: roomWords.kinds.bedroom.name })).toBeNull();

  await press(lessonWords.known.anotherRoom);
  expect(screen.getByRole("radio", { name: "The shop" })).toBeChecked();
  expect(screen.queryByRole("radio", { name: roomWords.kinds.garage.name })).toBeNull();
  await fireEvent.press(screen.getByRole("radio", { name: "Kitchen" }));
  await act(async () => jest.advanceTimersByTime(1000));
  expect(profileOf(store.getData()).firstRoomId).toBe("r2");
});

it("asks what the room is for that they have picked now, and about no other", async () => {
  const now = Date.now();
  const words = COURSE_DAYS["me-2"]!.cards.flatMap((c) => c.blocks);
  const purpose = words.find((b) => b.type === "write" && b.savesTo === "room.purpose")!;
  if (purpose.type !== "write") throw new Error("Not a question to write on");
  await store.commit(
    addRoom(store.getData(), { id: "r1", kind: "kitchen", name: "Kitchen", purpose: "Cook" }, now),
  );
  await store.commit([patchMain(store.getData(), "profile", { firstRoomId: "r1" }, now)]);
  await openAt("me-2", "room");
  const onward = () => press("Continue");
  const back = () => press(kitWords.back);
  const line = () => screen.getByLabelText(lessonWords.own);

  // A room nobody has said anything about: an empty box, with its own name over it.
  await press(lessonWords.known.anotherRoom);
  await pick(roomWords.kinds.bathroom.name);
  expect(roomInFocus(store.getData())?.name).toBe(roomWords.kinds.bathroom.name);
  await onward();
  expect(screen.queryByText("Cook")).toBeNull();
  expect(screen.getByText(roomWords.kinds.bathroom.name)).toBeTruthy();
  expect(line()).toHaveDisplayValue("");
  expect(screen.getByRole("radio", { name: roomWords.kinds.bathroom.purposes[0] })).toBeTruthy();
  await fireEvent.changeText(line(), "A long bath");
  await act(async () => jest.advanceTimersByTime(1000));

  // And back to the first one, which has a purpose.
  await back();
  await pick("Kitchen");
  await onward();
  expect(screen.getByText(purpose.again!)).toBeTruthy();
  expect(screen.getByText("Cook")).toBeTruthy();
  const rooms = Object.values(store.getData().rooms);
  expect(rooms.map((r) => r.purpose).sort()).toEqual(["A long bath", "Cook"]);
});

it("answers where things tempt them most from their own notes, with the count", async () => {
  for (const day of [1, 2, 3, 4, 5]) {
    const at = new Date(`2027-01-0${day}T09:00:00`).getTime();
    const draft = newPauseDraft(at, `${day}`);
    const place = day < 4 ? "thrift" : "online";
    await store.commit(savePause(store.getData(), { ...draft, place, outcome: "left" }, at));
  }
  await openAt("me-10", "pattern-guess");
  await pick("Online");
  expect(
    screen.getByText(lessonWords.told.places({ place: "thrift", days: 3, of: 5 })),
  ).toBeTruthy();
});

it("asks how the path is today, with nothing filled in, and keeps the answer at once", async () => {
  await store.commit(answerSafety(store.getData(), "paths", "problem", Date.now()));
  const block = await openAt("me-8", "way-out");
  if (block.type !== "pick") throw new Error("Not a question with answers");
  const [clear, tight, blocked] = block.options.map(({ label }) => label);
  const say = async (label = "") => {
    await fireEvent.press(screen.getByRole("radio", { name: label }));
    await act(async () => jest.advanceTimersByTime(1000));
    return safetyOf(store.getData()).answers.paths;
  };
  expect(screen.getByText(block.last!.blocked!)).toBeTruthy();
  for (const { label } of block.options)
    expect(screen.getByRole("radio", { name: label })).not.toBeChecked();
  // Going on without a word leaves the list as it is.
  await press("Continue");
  expect(safetyOf(store.getData()).answers.paths).toBe("problem");
  await press(kitWords.back);
  expect(await say(clear)).toBe("ok");
  expect(await say(tight)).toBe("problem");
  expect(await say(blocked)).toBe("problem");
});

it("speaks to how things come in, and leaves out what doesn’t fit", async () => {
  const day = COURSE_DAYS["me-4"]!;
  const titleOf = (value: string) =>
    day.cards.filter((card) => card.needs?.value === value).map((card) => card.title);
  await render(<CourseDayScreen id="me-4" />);
  const read = async () => {
    const titles: string[] = [];
    while (!screen.queryByRole("button", { name: "Something is tempting me" })) {
      await press("Continue");
      titles.push(...day.cards.flatMap((c) => (screen.queryByText(c.title) ? [c.title] : [])));
    }
    return titles;
  };
  await tick("I buy them");
  const titles = await read();
  expect(titles.slice(0, 2)).toEqual(titleOf("bought"));
  for (const other of ["free", "gift", "found"])
    for (const title of titleOf(other)) expect(titles).not.toContain(title);
  expect(JSON.stringify(day)).not.toMatch(/parking lot/i);
});

it("offers ready reasons to tap, keeps their own beside them, and answers the second side", async () => {
  const sides = await openAt("me-2", "both-sides");
  if (sides.type !== "twoSides") throw new Error("Not two sides");
  const [left, right] = [sides.ideas.left[0]!, sides.ideas.right[1]!];
  await tick(left);
  await tick(right);
  const [, own] = screen.getAllByLabelText(lessonWords.own);
  await fireEvent.changeText(own!, "It was Dad’s");
  expect(screen.getByRole("checkbox", { name: right })).toBeChecked();
  // The very next moment, and nothing of it is lost.
  await press("Continue");
  expect(saved("me-2")?.answers["both-sides"]).toEqual([left, `${right}\nIt was Dad’s`]);
  const [, back] = COURSE_DAYS["me-2"]!.cards.flatMap((c) =>
    c.blocks.flatMap((b) => (b.type === "replies" ? b.to : [])),
  );
  expect(screen.getByText(back!.reply)).toBeTruthy();
});

it("keeps every letter, also when they leave in the same moment", async () => {
  const block = await openAt("me-3", "stepping-around");
  if (block.type !== "write") throw new Error("Not a question to write on");
  await fireEvent.changeText(screen.getByLabelText(block.label), "The bags");
  await screen.unmount();
  expect(saved("me-3")?.answers["stepping-around"]).toBe("The bags");
});

it("has one main heading on the page of a lesson that isn’t there", async () => {
  await render(<CourseDayScreen id="me-99" />);
  const heading = screen.getByRole("header", { name: kitWords.notFound.title });
  expect(heading.props["aria-level"]).toBe(1);
});
