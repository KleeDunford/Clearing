import { SESSION_KEY, sessionStorage } from "./session-storage";

const mockStored = new Map<string, string>();
let mockWritesLeft = Infinity;
jest.mock("expo-secure-store", () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  getItemAsync: async (key: string) => mockStored.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    if (!/^[\w.-]+$/.test(key)) throw new Error("bad key");
    if (new Blob([value]).size > 2048) throw new Error("too large");
    if (mockWritesLeft-- <= 0) throw new Error("killed");
    mockStored.set(key, value);
  },
  deleteItemAsync: async (key: string) => void mockStored.delete(key),
}));

const session = (size: number, name = "Zoë 🪴") =>
  JSON.stringify({ access_token: "x".repeat(size), user: { name } });

beforeEach(() => {
  mockStored.clear();
  mockWritesLeft = Infinity;
});

test("a sign-in of any length and any name comes back whole", async () => {
  for (const size of [1, 1800, 5000]) {
    await sessionStorage.setItem(SESSION_KEY, session(size, "é".repeat(900)));
    const back = await sessionStorage.getItem(SESSION_KEY);
    expect(JSON.parse(back!)).toEqual(JSON.parse(session(size, "é".repeat(900))));
  }
});

test("a shorter one leaves no pieces of the longer one behind, and removing leaves nothing", async () => {
  await sessionStorage.setItem(SESSION_KEY, session(9000));
  await sessionStorage.setItem(SESSION_KEY, session(10));
  expect(mockStored.size).toBe(2);
  await sessionStorage.removeItem(SESSION_KEY);
  expect(mockStored.size).toBe(0);
  expect(await sessionStorage.getItem(SESSION_KEY)).toBeNull();
});

test("one that was cut off while saving reads as signed out, never as something half-right", async () => {
  await sessionStorage.setItem(SESSION_KEY, session(9000));
  mockWritesLeft = 2;
  await expect(
    sessionStorage.setItem(SESSION_KEY, session(9000).replace(/x/g, "y")),
  ).rejects.toThrow("killed");
  expect(await sessionStorage.getItem(SESSION_KEY)).toBeNull();
});

test("a browser with no room left keeps the renewed sign-in, not the one that stopped working", async () => {
  const kept: Record<string, string> = {};
  let full = false;
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => kept[key] ?? null,
      setItem(key: string, value: string) {
        if (full) throw new Error("QuotaExceededError");
        kept[key] = value;
      },
      removeItem: (key: string) => void delete kept[key],
    },
  });
  let browser!: typeof sessionStorage;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("react-native").Platform.OS = "web";
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    browser = require("./session-storage").sessionStorage;
  });
  await browser.setItem(SESSION_KEY, "first");
  full = true;
  await browser.setItem(SESSION_KEY, "renewed");
  expect(await browser.getItem(SESSION_KEY)).toBe("renewed");
  expect(kept).toEqual({}); // After a reload: signed out, and not signed in with something dead.
  full = false;
  await browser.setItem(SESSION_KEY, "again");
  expect(await browser.getItem(SESSION_KEY)).toBe("again");
  await browser.removeItem(SESSION_KEY);
  expect(await browser.getItem(SESSION_KEY)).toBeNull();
});
