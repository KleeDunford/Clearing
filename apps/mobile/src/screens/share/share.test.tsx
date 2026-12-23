import { share, SHARE_TEMPLATES } from "@clearing/content/share";
import { OFFERS, supporterSay, visitWords } from "@clearing/content/supporter";
import { DEFAULT_PROFILE, MAIN, profileOf } from "@clearing/core";
import type { Audience } from "@clearing/core";
import { Stack } from "expo-router";
import { act, fireEvent, renderRouter, screen, testRouter } from "expo-router/testing-library";
import { Share, Text } from "react-native";
import { commit, store } from "@/data";
import { ShareScreen } from ".";
import { VisitScreen } from "./visit";

const words = SHARE_TEMPLATES.company;

async function open(audience: Audience) {
  const app = await renderRouter({
    _layout: () => <Stack />,
    index: () => <Text>Home</Text>,
    "share/index": ShareScreen,
    "share/visit": VisitScreen,
  });
  await act(async () => commit([profile(audience)]));
  await testRouter.push("/share");
  return app;
}
const profile = (audience: Audience) => ({
  collection: "profile" as const,
  id: MAIN,
  value: { ...DEFAULT_PROFILE, createdAt: 1, updatedAt: 1, audience },
});
/** The screens under the open one stay in the tree, so take the last. */
const press = async (name: string) =>
  fireEvent.press((await screen.findAllByRole("button", { name })).at(-1)!);
const box = () => screen.getByLabelText(share.edit.field);

it("sends exactly what is in the box, keeps changes while Share is open, and leaves when done", async () => {
  const send = jest
    .spyOn(Share, "share")
    .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  const app = await open("me");

  await press(words.title);
  expect(box().props.value).toBe(words.message("today"));
  await fireEvent.changeText(box(), "Coffee on Saturday?");
  await testRouter.back();
  await press(words.title);
  expect(box().props.value).toBe("Coffee on Saturday?");

  await press(share.edit.send);
  expect(send).toHaveBeenCalledWith({ message: "Coffee on Saturday?" });
  expect(await screen.findByText(share.after.title)).toBeTruthy();
  await press(share.after.done);
  expect(app.getPathname()).toBe("/");

  // Nothing was kept: Share starts from its own words again.
  await testRouter.push("/share");
  await press(words.title);
  expect(box().props.value).toBe(words.message("today"));
});

it("shows a supporter what to say, and the updates to nobody but the person themselves", async () => {
  await open("supporter");
  expect(await screen.findByText(supporterSay.title)).toBeTruthy();
  expect(screen.queryByText(share.title)).toBeNull();
});

it("keeps the page for a visit however they leave it, with the words for the offer on it", async () => {
  await open("supporter");
  await testRouter.push("/share/visit");
  const { ask, say } = visitWords;
  const [, , alarms] = OFFERS;
  await fireEvent.changeText(await screen.findByLabelText(ask.together.label), "Cards");
  await fireEvent.press(screen.getByRole("radio", { name: alarms!.label }));
  await testRouter.back();
  expect(profileOf(store.getData()).answers).toMatchObject({
    "visit:together": "Cards",
    "visit:offer": "alarms",
  });

  await testRouter.push("/share/visit");
  expect(await screen.findByText("Cards")).toBeTruthy();
  expect(screen.getByText(`“${alarms!.say}”`)).toBeTruthy();
  expect(screen.getByText(say.offer)).toBeTruthy();
});
