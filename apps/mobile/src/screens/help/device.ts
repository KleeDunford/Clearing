/** What this device can do with a phone number or a link, and how to open one. */
import type { HelpAction } from "@clearing/content/help";
import { Linking, Platform } from "react-native";

/**
 * False on computers and tablets, where a Call button would do nothing and say nothing: the
 * number is shown large instead. An Android tablet can't be told from a phone here, so it gets
 * the button, and the number if that fails. Being wrong the other way would hide a Call button.
 */
export function canCall(): boolean {
  if (Platform.OS === "ios") return !Platform.isPad;
  if (Platform.OS === "web") return isPhoneBrowser();
  return true;
}

/** Wider than any phone and narrower than any tablet, on the short side. */
const PHONE = 540;

/**
 * A browser asked for "the desktop site" says it is a computer. A small screen to be touched is a
 * phone all the same.
 */
function isPhoneBrowser(): boolean {
  if (/iPhone|iPod|Android.+Mobile/.test(navigator.userAgent)) return true;
  return navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < PHONE;
}

/** False when nothing opened. Call it straight from a press. */
export async function openAction({ kind, href }: HelpAction): Promise<boolean> {
  try {
    // In a phone's browser, a call or text opened in a new tab leaves an empty tab behind.
    if (Platform.OS === "web" && kind !== "web") window.location.assign(href);
    else await Linking.openURL(href);
    return true;
  } catch {
    // An iPhone also reports it as failed when someone presses Cancel on "Call 988?".
    if (Platform.OS !== "ios" || kind !== "call") return false;
    return Linking.canOpenURL(href).catch(() => false);
  }
}

/** What to copy or type: the number, or the address without its "https://". */
export const plainly = ({ kind, label, href }: HelpAction) =>
  kind === "web"
    ? href.replace(/^https:\/\/|\/$/g, "")
    : (/[\d-]+$/.exec(label)?.[0] ?? href.replace("tel:", ""));
