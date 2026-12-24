import { help, helpScreen } from "@clearing/content/help";
import { patchMain, put } from "@clearing/core";
import { store } from "@/data";
import { router } from "expo-router";
import { act, fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { Linking } from "react-native";
import { HelpScreen } from ".";

afterEach(() => jest.restoreAllMocks());

it("calls at once, with no question first, and before the welcome", async () => {
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue();
  await renderRouter({ help: HelpScreen }, { initialUrl: "/help" });
  await fireEvent.press(screen.getByRole("button", { name: "Call 9 8 8" }));
  expect(open).toHaveBeenCalledWith("tel:988");
  expect(screen.queryByText(help.cantOpen)).toBeNull();
});

it("gives the number to use on another phone when nothing opens", async () => {
  jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no phone app"));
  jest.spyOn(Linking, "canOpenURL").mockResolvedValue(false);
  await renderRouter({ help: HelpScreen }, { initialUrl: "/help" });
  await fireEvent.press(screen.getByRole("button", { name: "Call 9 1 1" }));
  expect(await screen.findByText(help.cantOpen)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Copy 911" })).toBeTruthy();
});

it.each(help.sections.slice(2).map((s) => [s.id, s.title, s.resources.map((r) => r.name)]))(
  "/help?need=%s opens its own page with everyone on it",
  async (id, title, names) => {
    await renderRouter({ help: HelpScreen }, { initialUrl: `/help?need=${id}` });
    expect(screen.getByRole("header", { name: title as string })).toBeTruthy();
    for (const name of names as string[]) expect(screen.getByText(name)).toBeTruthy();
  },
);

it("has 911 beside the number for whoever was hurt or frightened, and a word first", async () => {
  await renderRouter({ help: HelpScreen }, { initialUrl: "/help?need=hurt" });
  const { title, intro, resources } = help.hurt;
  expect(screen.getByRole("header", { name: title })).toBeTruthy();
  expect(screen.getByText(intro!)).toBeTruthy();
  expect(resources.length).toBeGreaterThan(1);
  for (const { name } of resources) expect(screen.getByText(name)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Call 9 1 1" })).toBeTruthy();
});

it.each(["me", "supporter"] as const)("names who they can talk to: %s", async (audience) => {
  const at = { createdAt: 1, updatedAt: 1 };
  await store.commit([
    patchMain(store.getData(), "profile", { audience }, 1),
    put("course", {
      ...at,
      id: "supporter-4",
      cardIndex: 0,
      furthest: 0,
      answers: { myPerson: "Ana" },
      completedAt: null,
    }),
  ]);
  await renderRouter({ help: HelpScreen }, { initialUrl: "/help?need=talk" });
  expect(screen.getByText(/Ana/)).toBeTruthy();
});

it("calls the police in their town, once a supporter has written the number down", async () => {
  const { notThere, town } = helpScreen;
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue();
  await store.commit([patchMain(store.getData(), "profile", { audience: "supporter" }, 1)]);
  await renderRouter({ help: HelpScreen }, { initialUrl: "/help?need=far" });
  const save = () => fireEvent.press(screen.getByRole("button", { name: town.save }));
  await fireEvent.changeText(screen.getByLabelText(town.police), "911");
  await save();
  expect(screen.getByText(town.short)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(town.police), "(518) 555 0100");
  await save();
  expect(screen.getByRole("button", { name: "Call 5 1 8, 5 5 5, 0 1 0 0" })).toBeTruthy();

  await act(() => router.push("/help"));
  expect(screen.getByText(notThere.text)).toBeTruthy();
  const call = screen.getAllByRole("button", { name: "Call 5 1 8, 5 5 5, 0 1 0 0" });
  await fireEvent.press(call.at(-1)!);
  expect(open).toHaveBeenCalledWith("tel:5185550100");
});
