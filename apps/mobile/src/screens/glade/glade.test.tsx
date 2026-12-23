import { gladeOf, patchMain, put, rewardReflection, VISITOR_NAMES } from "@clearing/core";
import type { Change, Data, Visit } from "@clearing/core";
import { glade, thankYouNote, visitorWords, VISITOR_WORDS } from "@clearing/content/glade";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { now } from "@/services/clock";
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
    await press(/^Listen to the robin/);
    expect(store.getData().visits[id]!.seenAt).not.toBeNull();
    await press("Close");
    // It can still be opened tonight, and it is kept with the stories.
    await press(/^Listen to the robin/);
    expect(screen.getByText(/^Forty places, part 1$/)).toBeTruthy();
  });

  it("plants something once there are seeds enough, and says how many more otherwise", async () => {
    await fill((data) => rewardReflection(data, DATE, now()));
    await render(<GladeScreen />);
    await press(new RegExp(`^${glade.seeds.open}`));
    await press(new RegExp(`^${glade.flowers.title}`));
    await press(glade.flowers.title);
    expect(screen.getByText(glade.seeds.few(2))).toBeTruthy();
    await press("Back");
    await press(new RegExp(`^${glade.birds.title}`));
    await press(glade.birds.title);
    expect(gladeOf(store.getData()).birdsUntil).toBeTruthy();
    expect(screen.getByText(glade.birds.done)).toBeTruthy();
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
    await press(/^Listen to the robin/);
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
    expect(screen.getByText(visitorWords("robin").accepted)).toBeTruthy();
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
