/**
 * Words a screen holds in memory and never saves. "Erase everything" has to reach those too, or
 * they would still be there for whoever picks up the device next.
 */
const held = new Set<() => void>();

/** Call it once, where the words are held. */
export const onErase = (forget: () => void) => void held.add(forget);
export const forgetHeld = () => held.forEach((forget) => forget());
