/** The browser's own Back, with a history that behaves like one. */
import { act, useState } from "react";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Sheet } from "./sheet";
import { useWayBack } from "./way-back";

jest.mock("./icon", () => ({ Icon: () => null }));
jest.mock("react-native-svg", () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock("expo-router", () => jest.requireActual<object>("@/testing/router"));

const { createRoot } = jest.requireActual<{
  createRoot: (at: Element) => { render(app: ReactNode): void; unmount(): void };
}>("react-dom/client");
let root: ReturnType<typeof createRoot>;
const insets = { top: 0, bottom: 0, left: 0, right: 0 };
const frame = { x: 0, y: 0, width: 390, height: 844 };
const later = () => act(async () => new Promise((done) => setTimeout(done, 250)));
const show = async (app: ReactNode) => {
  await act(async () =>
    root.render(<SafeAreaProvider initialMetrics={{ frame, insets }}>{app}</SafeAreaProvider>),
  );
  await later();
};
/** What the router hears of. */
const heard = jest.fn();
const back = async () => {
  window.history.back();
  await later();
  // This document plays no animations, and a panel waits for the end of its own.
  const end = () => new Event("animationend", { bubbles: true });
  await act(async () => document.querySelectorAll("div").forEach((e) => e.dispatchEvent(end())));
};
const close = () =>
  act(async () => document.querySelector<HTMLElement>("[aria-label=Close]")!.click());
const page = (id: string) => window.history.pushState({ id }, "", `/${id}`);

beforeAll(() => window.addEventListener("popstate", () => heard(location.pathname)));
beforeEach(() => {
  heard.mockClear();
  document.body.innerHTML = "<div></div>";
  root = createRoot(document.body.firstElementChild!);
});
afterEach(() => act(async () => root.unmount()));

function Panels({ start }: { start: string[] }) {
  const [open, setOpen] = useState(start);
  return ["Plant something", "Who is the meal for?"].map((title, i) => (
    <Sheet
      key={title}
      open={open.includes(title)}
      title={title}
      onClose={() => setOpen(open.slice(0, i))}
    />
  ));
}
const shown = (title: string) =>
  document.body.textContent.replaceAll("\u00a0", " ").includes(title);

it("closes the panel on top first, and then leaves the page", async () => {
  page("today");
  page("glade");
  await show(<Panels start={["Plant something", "Who is the meal for?"]} />);
  expect(shown("Who is the meal for?")).toBe(true);
  await back();
  expect(shown("Who is the meal for?")).toBe(false);
  expect(shown("Plant something")).toBe(true);
  await back();
  expect(heard).not.toHaveBeenCalled();
  expect(location.pathname).toBe("/glade");
  await back();
  expect(heard).toHaveBeenCalledWith("/today");
});

it("goes past what was closed by its own button", async () => {
  page("today");
  page("glade");
  await show(<Panels start={["Plant something"]} />);
  await close();
  await later();
  await back();
  expect(heard.mock.calls).toEqual([["/today"]]);
});

it("the app's own way back counts pages, not steps", async () => {
  page("today");
  page("glade");
  await show(<Panels start={["Plant something"]} />);
  await close();
  window.history.go(-1);
  await later();
  expect(heard.mock.calls).toEqual([["/today"]]);
});

it("goes back through the steps of a flow one by one", async () => {
  page("today");
  page("sort");
  const seen: number[] = [];
  function Steps() {
    const [behind, setBehind] = useState(2);
    seen.push(behind);
    useWayBack(behind, () => setBehind(behind - 1));
    return null;
  }
  await show(<Steps />);
  await back();
  await back();
  expect(seen.at(-1)).toBe(0);
  expect(heard).not.toHaveBeenCalled();
  await back();
  expect(heard).toHaveBeenCalledWith("/today");
});
