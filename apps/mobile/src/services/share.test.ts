import * as Clipboard from "expo-clipboard";
import { Platform, Share } from "react-native";
import { canShare, shareText } from "./share";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));
const copy = jest.mocked(Clipboard.setStringAsync);

afterEach(() => {
  jest.restoreAllMocks();
  copy.mockReset().mockResolvedValue(true);
});

describe("on a phone", () => {
  test("shared, or closed without sharing", async () => {
    const share = jest.spyOn(Share, "share");
    share.mockResolvedValue({ action: "sharedAction", activityType: undefined });
    expect(await shareText("Hello")).toBe("shared");
    expect(share).toHaveBeenCalledWith({ message: "Hello" });
    share.mockResolvedValue({ action: "dismissedAction", activityType: undefined });
    expect(await shareText("Hello")).toBe("dismissed");
    expect(copy).not.toHaveBeenCalled();
  });

  test("copies when the menu won't open, and says when even that fails", async () => {
    jest.spyOn(Share, "share").mockRejectedValue(new Error("no menu"));
    expect(await shareText("Hello")).toBe("copied");
    copy.mockRejectedValue(new Error("no clipboard"));
    expect(await shareText("Hello")).toBe("failed");
  });
});

describe("in a browser", () => {
  beforeEach(() => void jest.replaceProperty(Platform, "OS", "web" as never));
  const browser = (share?: () => Promise<void>) =>
    Object.defineProperty(globalThis, "navigator", { value: { share }, configurable: true });

  test("without a share menu the words are copied", async () => {
    browser();
    expect(canShare()).toBe(false);
    expect(await shareText("Hello")).toBe("copied");
    expect(copy).toHaveBeenCalledWith("Hello");
  });

  test("closing the menu copies nothing", async () => {
    browser(() => Promise.reject(Object.assign(new Error(), { name: "AbortError" })));
    expect(await shareText("Hello")).toBe("dismissed");
    expect(copy).not.toHaveBeenCalled();
  });
});
