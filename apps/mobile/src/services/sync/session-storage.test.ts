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
