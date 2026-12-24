import type { Colors } from "./tokens";

/** The page under the app, once Settings can have changed it: public/index.html paints it first. */
export function paintBehind(color: Colors, isDark: boolean): void {
  document.documentElement.toggleAttribute("data-night", isDark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color.page);
}
