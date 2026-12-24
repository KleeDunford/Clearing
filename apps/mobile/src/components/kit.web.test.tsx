/** What the kit does in a browser for someone who gets around by keyboard, or listens to it. */
import { kitWords } from "@clearing/content/kit";
import { act, useState } from "react";
import type { ReactNode } from "react";
import type { Rating10 } from "@clearing/core";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InFront } from "@/testing/router";
import { AddField } from "./add";
import { Announcer } from "./announce";
import { ChoiceList, TickList } from "./choice";
import { Field } from "./field";
import { nameDialog } from "./focus";
import type { Spot } from "./focus";
import { Group } from "./layout";
import { LinkRow, Line, Lines } from "./lines";
import { List } from "./list";
import { More } from "./more";
import { Page } from "./page";
import { Tap } from "./pressable";
import { RatingTen } from "./rating";
import { Sheet } from "./sheet";
import { T } from "./text";

jest.mock("./icon", () => ({ Icon: () => null }));
jest.mock("./art", () => ({ Spot: () => null }));
jest.mock("./art/glass", () => ({ Glass: () => null, GLASS_SHAPE: 1, levelAt: () => 0 }));
jest.mock("react-native-svg", () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock("expo-router", () => jest.requireActual<object>("@/testing/router"));

interface Root {
  render(app: ReactNode): void;
  unmount(): void;
}
const { createRoot } = jest.requireActual<{ createRoot: (at: Element) => Root }>(
  "react-dom/client",
);
let root: Root;
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const insets = { top: 0, bottom: 0, left: 0, right: 0 };
const frame = { x: 0, y: 0, width: 390, height: 844 };
const show = async (app: ReactNode) => {
  await act(async () =>
    root.render(
      <SafeAreaProvider initialMetrics={{ frame, insets }}>
        <Announcer />
        <InFront value={true}>
          <Page>{app}</Page>
        </InFront>
      </SafeAreaProvider>,
    ),
  );
  await wait(1000);
};
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const one = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const focus = (e: HTMLElement) => act(async () => e.focus());
const key = (name: string) =>
  act(async () => {
    const e = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(e);
  });
const type = (text: string) =>
  act(async () => {
    const box = document.activeElement as HTMLTextAreaElement;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(box, text);
    box.dispatchEvent(new Event("input", { bubbles: true }));
  });
/** A <T> holds its last words together with a space that can't break. */
const reads = (e: Element | null) => (e?.textContent ?? "").replaceAll("\u00a0", " ").trim();
const press = async (name: string) => {
  const button = all("[role=button], button").find((e) => reads(e) === name)!;
  await focus(button);
  await act(async () => button.click());
};
/** This document plays no animations, and a panel waits for the end of its own. */
const played = async () => {
  const end = () => new Event("animationend", { bubbles: true });
  await act(async () => all("div").forEach((e) => e.dispatchEvent(end())));
  await wait(1000);
};
const said = () => {
  const region = all("[aria-live]").map(reads);
  return region.filter(Boolean).join(" ");
};

beforeEach(() => {
  jest.useFakeTimers();
  document.body.innerHTML = "<div></div>";
  root = createRoot(document.body.firstElementChild!);
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.useRealTimers();
});

const options = ["Bought", "A gift", "Nothing"].map((label) => ({
  value: label,
  label,
  alone: label === "Nothing",
}));

it("a group of ticks is one stop, the arrows only move, and one that stands alone says what it took", async () => {
  function What() {
    const [value, setValue] = useState<string[]>([]);
    return <TickList label="What came in?" options={options} value={value} onChange={setValue} />;
  }
  await show(<What />);
  const boxes = all("[role=checkbox]");
  const on = () => boxes.filter((e) => e.ariaChecked === "true").map((e) => e.textContent);
  expect(boxes.map((e) => e.tabIndex)).toEqual([0, -1, -1]);
  await focus(boxes[0]!);
  await key(" ");
  await key("End");
  expect(document.activeElement).toBe(boxes[2]);
  expect(on()).toEqual(["Bought"]);
  await key(" ");
  expect(on()).toEqual(["Nothing"]);
  await wait(200);
  expect(said()).toBe("Nothing. Bought is off.");
  await wait(5000);
  expect(said()).toBe("");
});

it("one box to tick is no group", async () => {
  const label = "Any of these?";
  await show(<TickList label={label} options={[options[0]!]} value={[]} onChange={() => {}} />);
  expect(one("[role=group]")).toBeNull();
});

it("a question is heard once, whether the title asks it or a line over the answers", async () => {
  const list = (label: string) => (
    <ChoiceList label={label} options={options} value={null} onChange={() => {}} />
  );
  await show(
    <>
      <T as="title">What came in?</T>
      {list("What came in?")}
      <Group label="From where?">{list("From where?")}</Group>
    </>,
  );
  expect(all("[role=radiogroup]").map((e) => e.ariaLabel)).toEqual([
    kitWords.answers,
    "From where?",
  ]);
  const printed = all("*").filter((e) => !e.childElementCount && reads(e) === "From where?");
  expect(printed.map((e) => e.ariaHidden)).toEqual(["true"]);
});

it("a button that folds answers away keeps its name when it is open", async () => {
  const label = "Where were you?";
  await show(
    <More label={label}>
      <ChoiceList label={label} options={options} value={null} onChange={() => {}} />
    </More>,
  );
  await press(label);
  const button = one("[aria-expanded=true]");
  expect([...button.querySelectorAll("[aria-hidden=true]")].filter((e) => reads(e))).toEqual([]);
  expect(reads(button)).toBe(label);
  expect(one("[role=radiogroup]")!.ariaLabel).toBe(kitWords.answers);
});

it("Enter in a line keeps focus there, and adding says what was added", async () => {
  const added: string[] = [];
  const enter = jest.fn();
  function Lists() {
    const [text, setText] = useState("");
    const [name, setName] = useState("");
    return (
      <>
        <AddField
          label="A reason"
          value={text}
          onChangeText={setText}
          onAdd={(reason) => added.push(reason)}
        />
        <Field label="Name" value={name} onChangeText={setName} onSubmitEditing={enter} />
      </>
    );
  }
  await show(<Lists />);
  const [reason, name] = all("textarea") as HTMLTextAreaElement[];
  await focus(reason!);
  await type(" It was a gift ");
  await key("Enter");
  await wait(1000);
  expect(added).toEqual(["It was a gift"]);
  expect([document.activeElement, reason!.value]).toEqual([reason, ""]);
  expect(said()).toBe("Added: It was a gift");
  await key("Enter");
  expect(added).toHaveLength(1);

  await focus(name!);
  await key("Enter");
  await wait(1000);
  expect(enter).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(name);
});

it("a line that takes no more says so, and how much was kept", async () => {
  function Name() {
    const [name, setName] = useState("");
    return <Field label="Name" value={name} onChangeText={setName} maxLength={6} />;
  }
  await show(<Name />);
  await focus(one("textarea"));
  await type("Spare");
  await wait(200);
  expect(said()).toBe("");
  await type("Spares");
  await wait(200);
  expect(said()).toBe(kitWords.full(6));
});

it("a digit fills the glass, a 1 and a 0 make ten, and its ends are heard with the question", async () => {
  const levels: Rating10[] = [];
  function How() {
    const [value, setValue] = useState<Rating10 | null>(null);
    const change = (to: Rating10) => {
      levels.push(to);
      setValue(to);
    };
    return (
      <RatingTen label="How bad?" low="not at all" high="a lot" value={value} onChange={change} />
    );
  }
  await show(<How />);
  const glass = one("[role=slider]");
  expect(glass.ariaLabel).toBe("How bad? 0 is not at all, 10 is a lot.");
  await focus(glass);
  for (const digit of ["7", "1", "0", "0"]) await key(digit);
  expect(levels).toEqual([7, 1, 10, 0]);
});

/** A panel over the page. What opened it is there afterwards, or not. */
function Opens({ stays }: { stays: boolean }) {
  const [open, setOpen] = useState(false);
  const [been, setBeen] = useState(false);
  return (
    <>
      <T as="title">Kitchen</T>
      <T as="heading">Steps</T>
      {been && !stays ? null : (
        <Tap onPress={() => setOpen(true)}>
          <T>Add a step</T>
        </Tap>
      )}
      <T as="heading">Notes</T>
      <LinkRow title="Another" onPress={() => {}} />
      <Sheet open={open} onClose={() => setOpen(false)} title="Your own step">
        <Tap
          onPress={() => {
            setBeen(true);
            setOpen(false);
          }}
        >
          <T>Done</T>
        </Tap>
      </Sheet>
    </>
  );
}

it.each([
  [true, "Add a step"],
  [false, "Steps"],
])("a panel is named by its title, and gives focus back (opener stays: %s)", async (stays, to) => {
  await show(<Opens stays={stays} />);
  await press("Add a step");
  await played();
  const dialog = one("[role=dialog]");
  const name = document.getElementById(dialog.getAttribute("aria-labelledby")!);
  expect(reads(name)).toBe("Your own step");
  await press("Done");
  await played();
  expect(one("[role=dialog]")).toBeNull();
  expect(reads(document.activeElement)).toBe(to);
});

it("a page that scrolls under its title has that name where a browser stops on it", () => {
  document.body.innerHTML =
    '<div aria-modal="true"><div style="overflow-y: auto"><h1>The robin</h1><p>Hello.</p></div></div>';
  nameDialog(one("h1") as unknown as Spot);
  const { id } = one("h1");
  expect(one("[aria-modal]").getAttribute("aria-labelledby")).toBe(id);
  expect(one("[role=article]").getAttribute("aria-labelledby")).toBe(id);
});

it("a list counts everything in it once", async () => {
  await show(
    <>
      <List columns>
        <Line title="Kitchen" />
        <>
          <Line title="Hall" />
          <Line title="Porch" />
        </>
        {null}
      </List>
      <Lines>
        <Line title="Another" />
      </Lines>
    </>,
  );
  expect(all("[role=listitem], li")).toHaveLength(4);
  expect(all("[aria-setsize='3']").map((e) => e.getAttribute("aria-posinset"))).toEqual([
    "1",
    "2",
    "3",
  ]);
});
