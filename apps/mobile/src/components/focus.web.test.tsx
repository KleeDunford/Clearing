/**
 * Where focus goes in a browser, with the real buttons, titles and pages of the kit in a real
 * document. What a phone does with the same rules: page.test.tsx.
 */
import { act, useState } from "react";
import type { ReactNode } from "react";
import { InFront } from "@/testing/router";
import { ChoiceList } from "./choice";
import { Page } from "./page";
import { Tap } from "./pressable";
import { ProgressBar } from "./progress";
import { T } from "./text";

jest.mock("./icon", () => ({ Icon: () => null }));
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
const settle = () => act(async () => jest.advanceTimersByTime(1000));
const show = async (app: ReactNode) => {
  await act(async () => root.render(app));
  await settle();
};
/** What it says. A short last word is held to the one before it by a space that can't break. */
const said = (e: Element | null) => e?.textContent?.replaceAll("\u00a0", " ");
const press = async (name: string) => {
  const all = [...document.querySelectorAll<HTMLElement>("[role=button], button")];
  const button = all.find((e) => said(e) === name)!;
  await act(async () => button.focus());
  await act(async () => button.click());
  await settle();
};
const key = (name: string) =>
  act(async () => {
    const e = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(e);
  });
const focused = () => said(document.activeElement);

beforeEach(() => {
  jest.useFakeTimers();
  document.body.innerHTML = "<div></div>";
  root = createRoot(document.body.firstElementChild!);
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.useRealTimers();
});

const Button = ({ name, onPress }: { name: string; onPress?: () => void }) => (
  <Tap onPress={onPress ?? (() => {})}>
    <T>{name}</T>
  </Tap>
);

/** Two pages, one behind the other, as the app keeps them. */
function App({
  button = "stays",
  name,
}: {
  button?: "stays" | "comes back" | "goes";
  name?: string;
}) {
  const [open, setOpen] = useState(false);
  const [been, setBeen] = useState(false);
  const there = button === "stays" || (button === "goes" ? !been : !open);
  const go = () => {
    setOpen(true);
    setBeen(true);
  };
  return (
    <>
      <InFront value={!open}>
        <Page>
          <T as="title">Today</T>
          <Button name="Something else" />
          {there ? <Button name="Go to Help" onPress={go} /> : null}
        </Page>
      </InFront>
      {open && (
        <InFront value={true}>
          <Page name={name}>
            <ProgressBar value={{ at: 3, of: 8 }} />
            <T as="label">Tuesday</T>
            <T as="title">Help</T>
            <Button name="Back" onPress={() => setOpen(false)} />
          </Page>
        </InFront>
      )}
    </>
  );
}

describe("a page", () => {
  it("leaves focus alone when the app opens", async () => {
    await show(<App />);
    expect(document.activeElement).toBe(document.body);
    expect(document.title).toBe("Today · Clearing");
  });

  it("puts focus on its title, and gives it back to the button that opened it", async () => {
    await show(<App />);
    await press("Go to Help");
    expect(focused()).toBe("Help");
    expect(document.activeElement!.tagName).toBe("H1");
    expect(document.title).toBe("Help · Clearing");
    // Someone who uses a mouse has no need of a ring round it.
    expect((document.activeElement as HTMLElement).style.outline).toMatch(/none/);

    await press("Back");
    expect(focused()).toBe("Go to Help");
    expect(document.title).toBe("Today · Clearing");
  });

  it("finds that button if it was drawn again, and goes to the title if it is gone", async () => {
    await show(<App button="comes back" />);
    await press("Go to Help");
    await press("Back");
    expect(focused()).toBe("Go to Help");

    await show(<App key="another" button="goes" />);
    await press("Go to Help");
    await press("Back");
    expect(focused()).toBe("Today");
  });

  it("hides what is behind it", async () => {
    await show(<App />);
    await press("Go to Help");
    const pages = [...document.querySelectorAll("[role=main]")];
    expect(pages.map((page) => getComputedStyle(page).visibility)).toEqual(["hidden", "visible"]);
  });

  it("says the line over the title and the step with it", async () => {
    await show(<App />);
    await press("Go to Help");
    const with_ = document.activeElement!.getAttribute("aria-describedby")!;
    expect(document.getElementById(with_)!.textContent).toBe("Tuesday. Step 3 of 8");
  });

  it("can keep the person's own words out of the browser's history", async () => {
    await show(<App name="A room" />);
    await press("Go to Help");
    expect(document.title).toBe("A room · Clearing");
  });
});

function Rows() {
  const [rows, setRows] = useState(["One", "Two", "Three"]);
  return (
    <Page>
      <T as="title">Rows</T>
      {rows.map((row) => (
        <Button key={row} name={row} onPress={() => setRows(rows.filter((r) => r !== row))} />
      ))}
    </Page>
  );
}

it("moves to the nearest button when the one in use goes away, and to the title after the last", async () => {
  await show(<Rows />);
  await press("Two");
  expect(focused()).toBe("Three");
  await press("Three");
  expect(focused()).toBe("One");
  await press("One");
  expect(focused()).toBe("Rows");
});

it("where one is picked, a group is one stop and the arrows, Home and End pick", async () => {
  const names = ["Kitchen", "Hall", "Porch"];
  function Where() {
    const [value, setValue] = useState("Hall");
    const options = names.map((label) => ({ value: label, label }));
    return <ChoiceList label="Where?" options={options} value={value} onChange={setValue} />;
  }
  await show(<Where />);
  const all = [...document.querySelectorAll<HTMLElement>("[role=radio]")];
  const stops = () => all.filter((e) => e.tabIndex === 0).map((e) => e.textContent);
  const picked = () => all.filter((e) => e.ariaChecked === "true").map((e) => e.textContent);
  expect(stops()).toEqual(["Hall"]);

  await act(async () => all[1]!.focus());
  for (const [name, to] of [
    ["ArrowDown", "Porch"],
    ["ArrowDown", "Kitchen"],
    ["End", "Porch"],
    ["Home", "Kitchen"],
  ] as const) {
    await key(name);
    expect([focused(), ...picked(), ...stops()]).toEqual([to, to, to]);
  }
});
