/** Printing a page of plain text. Browsers can; the phone apps have no printer of their own. */
import { Platform } from "react-native";

export const canPrint = () => Platform.OS === "web" && typeof window.print === "function";

/** Opens the browser's own print window with these words alone. False when that didn't work. */
export function printText(text: string): boolean {
  try {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    Object.assign(frame.style, { position: "fixed", width: "0", height: "0", border: "0" });
    document.body.append(frame);
    const page = frame.contentWindow;
    if (!page) return false;
    const sheet = page.document.createElement("div");
    sheet.textContent = text;
    Object.assign(sheet.style, {
      whiteSpace: "pre-wrap",
      font: "16px/1.6 Georgia, serif",
      color: "#000",
    });
    page.document.body.append(sheet);
    page.focus();
    page.print();
    // The window is done with it by then, also where print() doesn't wait.
    setTimeout(() => frame.remove(), 60_000);
    return true;
  } catch {
    return false;
  }
}
