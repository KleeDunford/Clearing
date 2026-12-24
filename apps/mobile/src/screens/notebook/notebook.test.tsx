import { history } from "@clearing/content/history";
import { patternWords } from "@clearing/content/patterns";
import { addMemory, blankDay, list, put } from "@clearing/core";
import type { Reflection } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { notebookWords } from "@clearing/content/notebook";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { deletePhoto } from "@/services/photos";
import { NotebookScreen, NotebookTab } from "./index";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  Redirect: ({ href }: { href: string }) => {
    mockRouter.replace(href);
    return null;
  },
}));
jest.mock("@/services/photos", () => ({
  ...jest.requireActual("@/services/photos"),
  deletePhoto: jest.fn(),
}));

const { memories, reframe, rule, confirmDelete, save } = notebookWords;
const press = (label: string) => fireEvent.press(screen.getByText(label));
const at = new Date("2027-01-05T10:00:00").getTime();

beforeEach(async () => {
  jest.clearAllMocks();
  await store.erase();
  const pan = { id: "pan", item: "Mom's saucepan", sentence: "Soup every Sunday.", photoId: "p1" };
  await store.commit(addMemory(store.getData(), pan, at));
});

it("writes a rule from an idea, changed to their own words", async () => {
  mockParams = { part: "rule", entry: "new" };
  await render(<NotebookScreen />);
  await press(save);
  screen.getByText(rule.missing);
  await press(rule.ideas[1]!);
  const field = screen.getByLabelText(rule.textLabel);
  expect(field.props.value).toBe(rule.ideas[1]);
  await fireEvent.changeText(field, "One comes in, two go out.");
  // Their own words can't be written over by a stray tap on an idea.
  expect(screen.queryByText(rule.ideas[0]!)).toBeNull();
  await press(save);
  expect(list(store.getData(), "ownWords")).toMatchObject([
    { kind: "rule", text: "One comes in, two go out." },
  ]);
});

it("keeps a change that wasn't saved, and deletes the photo only with the memory", async () => {
  mockParams = { part: "memories", entry: "pan" };
  const shown = await render(<NotebookScreen />);
  await fireEvent.changeText(screen.getByLabelText(memories.itemLabel), "A saucepan");
  await fireEvent.press(screen.getByLabelText("Back"));
  expect(store.getData().memories.pan).toMatchObject({ item: "Mom's saucepan", photoId: "p1" });
  expect(deletePhoto).not.toHaveBeenCalled();
  await shown.unmount();

  await render(<NotebookScreen />);
  screen.getByText(kitWords.draft.back);
  expect(screen.getByLabelText(memories.itemLabel).props.value).toBe("A saucepan");
  await press(kitWords.draft.startOver);
  expect(screen.getByLabelText(memories.itemLabel).props.value).toBe("Mom's saucepan");
  await press(notebookWords.remove);
  screen.getByText(memories.confirmDelete.body);
  const buttons = screen.getAllByText(confirmDelete.yes);
  await fireEvent.press(buttons[buttons.length - 1]!);
  expect(store.getData().memories).toEqual({});
  expect(deletePhoto).toHaveBeenCalledWith("p1");
});

const day = (id: string, patch: Partial<Reflection>) =>
  put("reflections", { ...blankDay(id), createdAt: 1, updatedAt: 1, ...patch });

it("opens on what they wrote last, with the way to every part and Patterns at the end", async () => {
  mockParams = {};
  await store.commit([
    day("2027-01-03", { learned: "Carol called", dayRating: 4 }),
    day("2027-01-04", {}),
  ]);
  await render(<NotebookTab />);
  await press("Carol called");
  for (const title of [history.title, memories.title, reframe.title, rule.title])
    await press(title);
  await press(patternWords.title);
  expect(mockRouter.push.mock.calls.flat()).toEqual([
    "/reflect/2027-01-03",
    "/history",
    "/notebook/memories",
    "/notebook/reframe",
    "/notebook/rule",
    "/patterns",
  ]);
});

it("keeps the words of a hard day on their own page", async () => {
  mockParams = {};
  await store.commit([day("2027-01-04", { learned: "I gave his shirts away", dayRating: 1 })]);
  await render(<NotebookTab />);
  expect(screen.queryByText("I gave his shirts away")).toBeNull();
  await press(notebookWords.covered);
  expect(mockRouter.push).toHaveBeenCalledWith("/reflect/2027-01-04");
});

it("is one inviting page while there is nothing in it", async () => {
  mockParams = {};
  await store.erase();
  await render(<NotebookTab />);
  screen.getByText(notebookWords.blank);
  expect(screen.queryByText(history.title)).toBeNull();
  await press(history.empty.button);
  await press(memories.add);
  expect(mockRouter.push.mock.calls.flat()).toEqual([
    "/reflect/today",
    "/notebook/memories?entry=new",
  ]);
});

it("has the thoughts they kept of an evening among their own words", async () => {
  mockParams = { part: "reframe" };
  await store.commit([
    day("2027-01-03", { reframe: "I can wait a day", keepThought: true }),
    day("2027-01-04", { reframe: "I am silly" }),
  ]);
  await render(<NotebookScreen />);
  expect(screen.queryByText("I am silly")).toBeNull();
  await press("I can wait a day");
  expect(mockRouter.push).toHaveBeenCalledWith("/reflect/2027-01-03");
});

it("still opens a link from before the parts had pages of their own", async () => {
  mockParams = { part: "rule", entry: "new", about: "weekday-6" };
  await render(<NotebookTab />);
  expect(mockRouter.replace).toHaveBeenCalledWith("/notebook/rule?entry=new&about=weekday-6");
  mockParams = { part: "nonsense" };
  await render(<NotebookScreen />);
  expect(mockRouter.replace).toHaveBeenLastCalledWith("/notebook");
});
