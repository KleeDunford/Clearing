/**
 * Sharing words the person has written and checked, through the share menu of the phone or browser.
 * Clearing never learns who got them.
 */
import * as Clipboard from "expo-clipboard";
import { Platform, Share } from "react-native";

/**
 * "shared": the menu did its part (Android can't say if they went through with it).
 * "dismissed": they closed the menu. "copied": there was no menu, so the words are on the
 * clipboard. "failed": neither worked, so show the words for them to copy by hand.
 */
export type ShareResult = "shared" | "dismissed" | "copied" | "failed";

/** False in browsers without a share menu, where `shareText` copies instead. */
export function canShare(): boolean {
  return Platform.OS !== "web" || typeof navigator.share === "function";
}

/** Call it straight from a press: browsers only open the menu then. */
export async function shareText(text: string): Promise<ShareResult> {
  if (canShare())
    try {
      const { action } = await openMenu(text);
      return action === Share.dismissedAction ? "dismissed" : "shared";
    } catch (error) {
      if ((error as Error).name === "AbortError") return "dismissed";
    }
  return (await copyText(text)) ? "copied" : "failed";
}

async function openMenu(text: string) {
  if (Platform.OS !== "web") return Share.share({ message: text });
  await navigator.share({ text });
  return { action: Share.sharedAction };
}

/** True once the text is on the clipboard. */
export async function copyText(text: string): Promise<boolean> {
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}
