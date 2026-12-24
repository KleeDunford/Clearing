import { CLEARED_MESSAGES, share, SHARE_TEMPLATES } from "@clearing/content/share";
import { choicesFor, OFFERS, wordsFor } from "@clearing/content/supporter";
import {
  addDays,
  DEFAULT_PROFILE,
  formatDate,
  journalDateFor,
  MAIN,
  patchMain,
  profileOf,
} from "@clearing/core";
import type { Audience, Profile } from "@clearing/core";
import { Stack } from "expo-router";
import { act, fireEvent, renderRouter, screen, testRouter } from "expo-router/testing-library";
import { Share, Text } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { ShareScreen } from ".";
import { NeedingRoomScreen } from "./room";
import { ShowingScreen } from "./showing";
import { ThrowingScreen } from "./throwing";
import { VisitScreen } from "./visit";

const visiting = wordsFor(false);
const together = wordsFor(true);
const words = SHARE_TEMPLATES.company;

async function open(audience: Audience) {
  const app = await renderRouter({
    _layout: () => <Stack />,
    index: () => <Text>Home</Text>,
    "share/index": ShareScreen,
    "share/visit": VisitScreen,
    "share/throwing": ThrowingScreen,
    "share/room": NeedingRoomScreen,
    "share/showing": ShowingScreen,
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
const say = (patch: Partial<Profile>) =>
  act(async () => commit([patchMain(store.getData(), "profile", patch, 1)]));
/** The screens under the open one stay in the tree, so take the last. */
const press = async (name: string | RegExp) =>
  fireEvent.press((await screen.findAllByRole("button", { name })).at(-1)!);
const box = () => screen.getByLabelText(share.edit.field);

it("sends exactly what is in the box, keeps changes until they are sent, and leaves when done", async () => {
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
  expect(await screen.findByText(visiting.say.title)).toBeTruthy();
  expect(screen.queryByText(share.title)).toBeNull();
});

it("has words for someone whose home was cleared, which nobody finds in the list", async () => {
  await open("me");
  expect(screen.queryByText(/cleared out/)).toBeNull();
  await testRouter.push("/share?say=cleared");
  await screen.findByLabelText(share.edit.field);
  expect(box().props.value).toBe(CLEARED_MESSAGES.cleared);
});

it("keeps the page for a visit however they leave it, and all of it once they say how it went", async () => {
  await open("supporter");
  await testRouter.push("/share/visit");
  const { ask, say, after, been, anew } = visiting.visit;
  const alarms = choicesFor(OFFERS, false).find((offer) => offer.value === "alarms");
  // A day can be picked, and taken off again.
  const tomorrow = await screen.findByRole("radio", { name: ask.days.tomorrow });
  await fireEvent.press(tomorrow);
  expect(screen.getByText(ask.part)).toBeTruthy();
  await fireEvent.press(tomorrow);
  expect(screen.queryByText(ask.part)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText(ask.together.label), "Cards");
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
  // Smoke alarms are asked about again, so a no isn't the end of it.
  expect(screen.getByText(`“${alarms!.ifNo}”`)).toBeTruthy();

  // It has been: one line for next time, with its day, and it isn't asked again.
  await press(new RegExp(`${after.detail}$`));
  await fireEvent.changeText(await screen.findByLabelText(after.field), "Leave the garage");
  await press(after.save);
  expect(await screen.findByText("Leave the garage")).toBeTruthy();
  expect(screen.getByText(formatDate(journalDateFor(now())))).toBeTruthy();
  expect(screen.getByText("Cards")).toBeTruthy();
  expect(screen.getAllByText(been).length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: new RegExp(`${after.detail}$`) })).toBeNull();

  // The next one begins with it. Whoever goes back without a change has the page they had.
  await press(anew);
  expect((await screen.findByLabelText(ask.together.label)).props.value).toBe("Cards");
  expect(screen.getByText(ask.again)).toBeTruthy();
  await press("Back");
  expect(screen.getAllByText(been).length).toBeGreaterThan(0);
  await press(anew);
  await fireEvent.changeText(await screen.findByLabelText(ask.together.label), "A walk");
  await press(ask.done);
  expect(await screen.findByText("A walk")).toBeTruthy();
  expect(screen.getByText("Leave the garage")).toBeTruthy();
  expect(screen.queryByText(been)).toBeNull();
});

it("is a page about this week for two who live together, without a day or a visit", async () => {
  await open("supporter");
  await say({ liveTogether: "yes" });
  const { title, ask, after, change, anew, mine, notes } = together.visit;
  await testRouter.push("/share/visit");
  await fireEvent.changeText(await screen.findByLabelText(ask.together.label), "Breakfast out");
  expect(screen.queryByText(ask.when)).toBeNull();
  await press(new RegExp(notes.always));
  await fireEvent.changeText(screen.getByLabelText(ask.agreed.label), "The window end is clear");
  await press(ask.done);
  expect(await screen.findByText("Breakfast out")).toBeTruthy();
  expect(screen.getAllByText(title).length).toBeGreaterThan(0);
  expect(screen.queryByText(/visit/i)).toBeNull();
  expect(screen.getByText(mine.agreed)).toBeTruthy();
  // A line in the middle of the week is added, and the week goes on.
  await press(new RegExp(`${after.detail}$`));
  expect(await screen.findByLabelText(after.field)).toBeTruthy();
  expect(screen.queryByRole("button", { name: after.skip })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText(after.field), "Not before coffee");
  await press(after.save);
  expect(await screen.findByText("Not before coffee")).toBeTruthy();
  expect(screen.getByText("Breakfast out")).toBeTruthy();
  expect(screen.getByText("The window end is clear")).toBeTruthy();
  expect(screen.getAllByText(title).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: change })).toBeTruthy();
  // A new one can begin before the week is over, and not on the day it began.
  expect(screen.queryByRole("button", { name: anew })).toBeNull();
  const { answers } = profileOf(store.getData());
  await say({ answers: { ...answers, "visit:since": addDays(journalDateFor(now()), -2) } });
  expect(screen.getByRole("button", { name: anew })).toBeTruthy();
});

it("keeps their page behind one more tap while details are hidden", async () => {
  await open("supporter");
  await say({ answers: { "visit:together": "Lunch" } });
  await act(async () => commit([patchMain(store.getData(), "settings", { discreet: true }, 1)]));
  await testRouter.push("/share/visit");
  const { cover } = visiting.visit;
  expect(await screen.findByText(cover.title)).toBeTruthy();
  expect(screen.queryByText("Lunch")).toBeNull();
  await press(cover.show);
  expect(await screen.findByText("Lunch")).toBeTruthy();
});

it("asks whose it is before something is thrown out, and keeps nothing of the answer", async () => {
  await open("supporter");
  const before = store.getData();
  await testRouter.push("/share/throwing");
  const { whose, hour, mend } = visiting.throwing;
  for (const { value, label, reply, ask } of whose.answers) {
    await fireEvent.press(await screen.findByRole("radio", { name: label }));
    expect(screen.getByText(reply)).toBeTruthy();
    if (ask) expect(screen.getByText(`“${ask}”`)).toBeTruthy();
    // Their own bag needs nothing in its place.
    expect(!!screen.queryByText(hour.title)).toBe(value !== "mine");
  }
  await press(new RegExp(mend.title));
  expect(screen.getByText(mend.steps[0]!)).toBeTruthy();
  expect(store.getData()).toBe(before);
});

it("offers one page for their eyes while nobody else can get Clearing, with nothing else on it", async () => {
  await open("supporter");
  await say({ answers: { "visit:together": "Lunch" } });
  const { showing } = visiting;
  await testRouter.push("/share/showing");
  expect(await screen.findByText(showing.lede)).toBeTruthy();
  expect(screen.queryByText(showing.app.send)).toBeNull();
  await press(showing.open);
  expect(await screen.findByText(showing.page.key)).toBeTruthy();
  expect(screen.queryByText("Lunch")).toBeNull();
  // A way to close it, and no other.
  expect(screen.getAllByRole("button")).toHaveLength(1);
  // And the message isn't there for whoever kept an old link.
  await testRouter.push("/share?say=showing");
  expect(screen.queryByText(/Want the name|wanted you to have the name/)).toBeNull();
});

it("has the two numbers of Help, and the name they gave, on the page about needing room", async () => {
  await open("supporter");
  await say({ liveTogether: "yes" });
  await testRouter.push("/share/room");
  expect(await screen.findByText(together.room.title)).toBeTruthy();
  expect(screen.getByText("NAMI Family Caregiver HelpLine")).toBeTruthy();
  expect(screen.getByRole("button", { name: /7 2 3 3/ })).toBeTruthy();
});
