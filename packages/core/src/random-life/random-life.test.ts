declare const process: { env: Record<string, string> };
import { checkBackup, live, restored } from ".";

const SEEDS = Array.from(
  { length: Number(process.env.LIVES ?? 6) },
  (_, i) => i + Number(process.env.FROM ?? 0),
);

test.each(SEEDS)("a life of any actions in any order keeps every promise (%i)", (seed) => {
  const { data, now } = live(seed, Number(process.env.STEPS ?? 250));
  expect(checkBackup(data, now).fresh).toEqual(restored(data, now));
});
