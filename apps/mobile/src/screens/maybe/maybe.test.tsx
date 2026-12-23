import { createMaybeBox, list } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { maybeWords } from "@clearing/content/maybe";
import { unsavedWords } from "@clearing/content/notebook";
import { flowWords } from "@clearing/content/pause";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { MaybeRevisitScreen } from "./revisit";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
const DAY = 86_400_000;
let mockNow = 0;
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => mockNow,
}));

const press = (label: string) => fireEvent.press(screen.getByText(label));

beforeEach(async () => {
  jest.clearAllMocks();
  mockNow = new Date("2027-01-05T10:00:00").getTime();
  await store.erase();
  const cables = { id: "cables", label: "Spare cables", where: "", revisitOn: "2027-02-04" };
  await store.commit(createMaybeBox(store.getData(), { ...cables, sortId: null }, mockNow));
});

it("asks what they needed on the day, and says back what they found out", async () => {
  mockNow += 30 * DAY;
  await render(<MaybeRevisitScreen id="cables" />);
  await press(kitWords.next);
  screen.getByText(maybeWords.revisit.missing);
  await press("No, nothing");
  await press(kitWords.next);
  await press("Let it go");
  await press(maybeWords.revisit.save);
  screen.getByText(/You went 30 days without needing it/);
  expect(store.getData().maybeBoxes.cables).toMatchObject({
    neededAnything: false,
    outcome: "letGo",
    revisitedAt: mockNow,
  });

  // A slip of the finger: going back and answering again leaves no trace of the first answer.
  await fireEvent.press(screen.getByLabelText("Back"));
  await fireEvent.press(screen.getByLabelText("Back"));
  await press("Yes, I used something");
  await press(kitWords.next);
  await press("Wait a while longer");
  await press(maybeWords.revisit.save);
  expect(store.getData().maybeBoxes.cables).toMatchObject({
    neededAnything: true,
    outcome: "waitMore",
  });
  await fireEvent.press(screen.getByLabelText("Back"));
  await fireEvent.press(screen.getByLabelText("Back"));
  await press("No, nothing");
  await press(kitWords.next);
  await press("Keep what I want");
  await press(maybeWords.revisit.save);
  expect(store.getData().maybeBoxes.cables).toMatchObject({
    neededAnything: false,
    outcome: "keptSome",
    revisitOn: "2027-02-04",
  });
});

it("lets a waiting box be changed or taken out, and asks nothing before its day", async () => {
  await render(<MaybeRevisitScreen id="cables" />);
  expect(screen.queryByText(maybeWords.revisit.neededLabel)).toBeNull();
  await press(maybeWords.change);
  await fireEvent.changeText(screen.getByLabelText(maybeWords.form.labelLabel), "Old cables");
  await fireEvent.press(screen.getByLabelText("Back"));
  await press(unsavedWords.stay);
  await press(maybeWords.form.save);
  expect(list(store.getData(), "maybeBoxes")).toMatchObject([
    { label: "Old cables", revisitOn: "2027-02-04" },
  ]);

  await press(maybeWords.remove);
  await press(maybeWords.confirmRemove.yes);
  expect(store.getData().maybeBoxes).toEqual({});
  expect(mockRouter.back).toHaveBeenCalled();
});

it("keeps every answer and word of a look that was not finished, and asks before closing", async () => {
  mockNow += 30 * DAY;
  const { revisit } = maybeWords;
  const first = await render(<MaybeRevisitScreen id="cables" />);
  await press("Yes, I used something");
  await press(kitWords.next);
  await fireEvent.changeText(screen.getByLabelText(revisit.noteLabel), "The long one");
  await first.unmount();
  expect(store.getData().maybeBoxes.cables).toMatchObject({ outcome: null, note: "" });

  // The same step, and the same words.
  const second = await render(<MaybeRevisitScreen id="cables" />);
  expect(screen.getByLabelText(revisit.noteLabel).props.value).toBe("The long one");
  await fireEvent.press(screen.getByLabelText(kitWords.close));
  await press(flowWords.close.keep);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  await second.unmount();

  const third = await render(<MaybeRevisitScreen id="cables" />);
  await fireEvent.press(screen.getByLabelText(kitWords.close));
  await press(flowWords.close.leave);
  await third.unmount();
  expect(store.getData().drafts).toEqual({});
  await render(<MaybeRevisitScreen id="cables" />);
  screen.getByText(revisit.neededLabel);
});
