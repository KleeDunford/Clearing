import { check, checkBackup, live, restored } from ".";
import { importChanges } from "../backup";
import { applyChanges } from "../data";

/** Fixed, so that this fails only when something was changed. To look further, raise these two. */
const LIVES = 6;
const STEPS = 200;
const seeds = Array.from({ length: LIVES }, (_, seed) => seed);

test.each(seeds)("months of doing anything, in any order, keep every promise (%i)", (seed) => {
  const { data, now } = live(seed, STEPS);
  expect(checkBackup(data, now).fresh).toEqual(restored(data, now));
});

test("a backup joins a second life that began apart, once", () => {
  const old = live(100, STEPS / 2);
  const mine = live(101, STEPS / 2);
  const now = Math.max(old.now, mine.now);
  const { file } = checkBackup(old.data, now);
  const data = applyChanges(mine.data, importChanges(mine.data, file, now));
  check(data, now, true);
  expect(importChanges(data, file, now + 1)).toEqual([]);
  // And life goes on.
  live(102, STEPS / 2, { data, now, did: [], joined: true });
});
