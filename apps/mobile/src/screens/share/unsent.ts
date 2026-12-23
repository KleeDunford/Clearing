/**
 * Words changed and not sent yet, so stepping back to the list by mistake loses nothing. They are
 * in memory only, and gone as soon as Share is closed: the screen promises no copy is kept.
 */
import { useEffect } from "react";

const unsent = new Map<string, string>();
let open = 0;

export const recall = (say: string) => unsent.get(say);

/** An empty box is forgotten, so picking the message again brings its words back. */
export function remember(say: string, text: string) {
  if (open && text.trim()) unsent.set(say, text);
  else unsent.delete(say);
}

/** For the list under the message: its closing is the end of Share. */
export function useUnsent() {
  useEffect(() => {
    open += 1;
    return () => {
      open -= 1;
      if (!open) unsent.clear();
    };
  }, []);
}
