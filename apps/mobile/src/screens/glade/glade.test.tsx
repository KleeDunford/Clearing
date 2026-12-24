import {
  addDays,
  gladeOf,
  markVisitSeen,
  patchMain,
  put,
  rewardReflection,
  VISITOR_NAMES,
} from "@clearing/core";
import type { Change, Data, Visit } from "@clearing/core";
import { glade, thankYouNote, visitorWords, VISITOR_WORDS } from "@clearing/content/glade";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { now } from "@/services/clock";
import { InFront } from "@/testing/router";
import { pagesOf } from "./parts/pages";
import { placesFor, SAFE } from "./art/scene";
import { nearer, phaseFor, pictureSize, whereTheyStand } from "./picture/places";
import { GladeScreen } from "./index";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => ({ push: mockPush }),
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
let mockTime = new Date(2027, 0, 5, 20, 0).getTime();
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => (mockTime += 1000),
}));

const DATE = "2027-01-05";
const EVERY_PART = ["glade", "pond", "stream", "orchard", "hilltop"];
const visit = (visitorId: string, more: Partial<Visit> = {}): Visit => ({
  id: `${DATE}:${visitorId}`,
  journalDate: DATE,
  visitorId,
  chapter: 0,
  offer: null,
  offerResult: null,
  seenAt: null,
  createdAt: now(),
  updatedAt: now(),
  ...more,
});

describe("the picture", () => {
  it("gives everyone a place of their own, whoever comes", () => {
    for (const areas of [["glade"], ["glade", "pond"], EVERY_PART])
      for (let i = 0; i < VISITOR_NAMES.length; i++) {
        const here = [0, 2, 5, 7].map((n) => visit(VISITOR_NAMES[(i + n) % VISITOR_NAMES.length]!));
        const places = whereTheyStand(here, areas).map((s) => s.place.id);
        expect(new Set(places).size).toBe(4);
      }
  });

  it("brings whoever has something to say a step closer, and never off the paper", () => {
    for (const place of placesFor(EVERY_PART)) {
      const closer = nearer(place);
      expect(closer.scale).toBeGreaterThan(place.scale);
      expect(closer.y).toBeLessThan(SAFE.bottom);
      expect(closer.x).toBe(place.x);
    }
  });

  it("leaves out a visitor it has no drawing for", () => {
    expect(whereTheyStand([visit("badger"), visit("robin")], ["glade"])).toHaveLength(1);
  });

  it("always leaves room under it on a phone", () => {
    for (const [width, height] of [
      [320, 504],
      [390, 780],
      [820, 1116],
      [1280, 736],
    ] as const)
      for (const first of [true, false])
        expect(pictureSize({ width, height }, 1, first).height).toBeLessThanOrEqual(height * 0.78);
  });

  it("has the light of the hour", () => {
    const at = (hour: number) => phaseFor(new Date(2027, 0, 5, hour).getTime());
    expect([3, 6, 12, 19, 22].map(at)).toEqual(["night", "dawn", "day", "dusk", "night"]);
  });
});

it("pages turn at the end of a sentence and lose no words", () => {
  for (const { story } of Object.values(VISITOR_WORDS))
    for (const part of story)
      for (const fits of [120, 200, 400]) {
        const pages = pagesOf(part, fits);
        expect(pages.join(" ")).toBe(part);
        for (const page of pages) expect(page).toMatch(/[.?!]”?$/);
      }
});

describe("the screen", () => {
  const fill = (...changes: ((data: Data) => Change[])[]) =>
    act(async () => {
      for (const change of changes) await store.commit(change(store.getData()));
    });
  beforeEach(async () => {
    setDoubleTap(0);
    await store.erase();
    mockPush.mockClear();
  });
  const press = (name: string | RegExp) =>
    fireEvent.press(screen.getAllByRole("button", { name })[0]!);

  it("shows the way to the look-back before anybody has come", async () => {
    await render(<GladeScreen />);
    expect(screen.getByText(glade.nobodyYet)).toBeTruthy();
    await press(glade.lookBack);
    expect(mockPush).toHaveBeenCalledWith(`/reflect/${DATE}`);
  });

  it("counts a visit as heard once it is opened, so the same part never waits again", async () => {
    await fill((data) => rewardReflection(data, DATE, now()));
    await render(<GladeScreen />);
    const id = `${DATE}:robin`;
    expect(store.getData().visits[id]!.seenAt).toBeNull();
    await press(/^Read the robin’s story/);
    expect(store.getData().visits[id]!.seenAt).not.toBeNull();
    await press("Close");
    // It can still be opened tonight, and it is kept with the stories.
    expect(screen.queryByRole("button", { name: /^Read the robin/ })).toBeNull();
    await press(/^The robin\. Small/);
    expect(screen.getByText(/^Forty places, part 1$/)).toBeTruthy();
  });

  // What lies over the page also lies over the next one, and Help would open out of sight.
  it("makes way for Help, and is there again afterwards", async () => {
    await fill((data) => rewardReflection(data, DATE, now()));
    const at = (front: boolean) => (
      <InFront value={front}>
        <GladeScreen />
      </InFront>
    );
    const { rerender } = await render(at(true));
    const helps = () => screen.queryAllByRole("button", { name: "Help" }).length;
    const before = helps();
    await press(/^Read the robin’s story/);
    expect(helps()).toBe(before + 1);
    await fireEvent.press(screen.getAllByRole("button", { name: "Help" }).at(-1)!);
    expect(mockPush).toHaveBeenCalledWith("/help");
    await rerender(at(false));
    expect(screen.queryByText(/^Forty places, part 1$/)).toBeNull();
    await rerender(at(true));
    expect(screen.getByText(/^Forty places, part 1$/)).toBeTruthy();
  });

  const seeds = (n: number, date = DATE) =>
    put("ledger", {
      id: `extra:${n}`,
      kind: "practice",
      amount: n,
      journalDate: date,
      createdAt: now(),
      updatedAt: now(),
    });

  it("is one plain line before anybody has come, whatever has been done elsewhere", async () => {
    await fill(() => [seeds(12)]);
    await render(<GladeScreen />);
    expect(screen.getByText(glade.nobodyYet)).toBeTruthy();
    expect(screen.queryByText(glade.something.title)).toBeNull();
    expect(screen.queryByText(glade.spots.title)).toBeNull();
  });

  const something = new RegExp(`^${glade.something.title}`);

  it("offers what can be done now, and doesn't speak of the rest", async () => {
    await fill((data) => rewardReflection(data, DATE, now()));
    await render(<GladeScreen />);
    // Nobody has told them anything yet, so there is nobody to cook for.
    await press(`${glade.something.title}. ${glade.something.now(["birds"])}`);
    expect(screen.getByText(glade.something.from)).toBeTruthy();
    for (const other of [glade.flowers, glade.meal, glade.paths])
      expect(screen.queryByText(other.title)).toBeNull();
    await press(new RegExp(`^${glade.birds.title}`));
    await press(glade.birds.button());
    expect(gladeOf(store.getData()).birdsUntil).toBeTruthy();
    expect(screen.getByText(glade.birds.done())).toBeTruthy();
    // With nothing left to do, the row is gone, and there is no word about it.
    expect(screen.queryByRole("button", { name: something })).toBeNull();
  });

  it("asks who the meal is for, and says so when nobody is picked", async () => {
    await fill(
      (data) => rewardReflection(data, DATE, now()),
      (data) => markVisitSeen(data, [`${DATE}:robin`], now()),
      () => [seeds(3), put("visits", visit("fox", { seenAt: 1 }))],
    );
    await render(<GladeScreen />);
    await press(something);
    await press(new RegExp(`^${glade.meal.title}`));
    expect(screen.getByText(glade.meal.ask)).toBeTruthy();
    await press(glade.meal.title);
    expect(screen.getByText(glade.meal.needs)).toBeTruthy();
    expect(gladeOf(store.getData()).meal).toBeNull();
    await fireEvent.press(screen.getByRole("radio", { name: "Fox" }));
    await press(glade.meal.button("fox"));
    expect(gladeOf(store.getData()).meal?.visitorId).toBe("fox");
  });

  it("says that a thank-you note has come, a week after the thing went", async () => {
    const note = (daysAgo: number) =>
      put("thankYous", {
        id: `n${daysAgo}`,
        journalDate: addDays(DATE, -daysAgo),
        visitorId: "traveler",
        thingId: "basket",
        text: "It carried plums.",
        createdAt: now(),
        updatedAt: now(),
      });
    await fill(
      (data) => rewardReflection(data, DATE, now()),
      () => [note(6)],
    );
    const { unmount } = await render(<GladeScreen />);
    expect(screen.queryByText(glade.thankYous.come("traveler"))).toBeNull();
    await unmount();
    await fill(() => [note(7)]);
    await render(<GladeScreen />);
    await press(/^A note from the traveler/);
    expect(mockPush).toHaveBeenCalledWith("/notebook/thankYous");
  });

  it("gives a thing away once somebody is chosen, and not on a double tap", async () => {
    await fill((data) => rewardReflection(data, DATE, now()));
    await render(<GladeScreen />);
    await press("The basket");
    setDoubleTap(450);
    await press(glade.passOn.title("basket"));
    await press(glade.passOn.to("robin"));
    expect(gladeOf(store.getData()).spots).toContain("basket");
    setDoubleTap(0);
    await press(glade.passOn.to("robin"));
    expect(gladeOf(store.getData()).spots).not.toContain("basket");
    expect(Object.values(store.getData().thankYous)).toHaveLength(1);
  });

  it("passes a thing on to make room for one that is offered", async () => {
    const full = ["basket", "stool", "lantern", "umbrella", "kite"];
    await fill(
      (data) => rewardReflection(data, DATE, now()),
      (data) => [
        put("visits", visit("robin", { offer: { kind: "gives", thingId: "teapot" } })),
        patchMain(data, "glade", { spots: full }, now()),
      ],
    );
    await render(<GladeScreen />);
    await press(/^Read the robin’s story/);
    while (screen.queryByRole("button", { name: glade.visitors.next }))
      await press(glade.visitors.next);
    expect(screen.queryByRole("button", { name: glade.offers.accept })).toBeNull();
    await press(glade.passOn.start);
    await fireEvent.press(screen.getAllByRole("button", { name: "The stool" }).at(-1)!);
    await press(glade.passOn.to("robin"));
    expect(screen.getByText(visitorWords("robin").given)).toBeTruthy();
    expect(Object.values(store.getData().thankYous)[0]!.text).toBe(thankYouNote("robin", "stool"));
    await press(glade.visitors.next);
    await press(glade.offers.accept);
    expect(gladeOf(store.getData()).spots).toEqual([
      "basket",
      "teapot",
      "lantern",
      "umbrella",
      "kite",
    ]);
    expect(screen.getByText(visitorWords("robin").presents[0]!.accepted)).toBeTruthy();
  });

  it("has a new speech for a second present", async () => {
    const [first, second] = visitorWords("robin").presents;
    await fill(
      (data) => rewardReflection(data, DATE, now()),
      () => [
        put(
          "visits",
          visit("robin", {
            id: "earlier",
            createdAt: 1,
            offer: { kind: "gives", thingId: "kite" },
            offerResult: "declined",
            seenAt: 1,
          }),
        ),
        put("visits", visit("robin", { offer: { kind: "gives", thingId: "teapot" } })),
      ],
    );
    await render(<GladeScreen />);
    await press(/^Read the robin’s story/);
    while (screen.queryByRole("button", { name: glade.visitors.next }))
      await press(glade.visitors.next);
    expect(screen.queryByText(first!.offer("a teapot"))).toBeNull();
    expect(screen.getByText(second!.offer("a teapot"))).toBeTruthy();
    await press(glade.offers.decline);
    expect(screen.getByText(second!.declined)).toBeTruthy();
  });

  it("stands up to a thing from a newer version of the app", async () => {
    await fill(
      (data) => rewardReflection(data, DATE, now()),
      (data) => [patchMain(data, "glade", { spots: ["tuba", null, null, null, null] }, now())],
    );
    await render(<GladeScreen />);
    expect(screen.getByText(glade.title)).toBeTruthy();
  });
});
