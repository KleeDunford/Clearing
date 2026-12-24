import { newSyncState, patchMain, put, remove, runSync } from "@clearing/core";
import type { OwnWords, SyncState } from "@clearing/core";
import { fakeServer } from "@clearing/core/sync/fake-server";
import type { FakeServer } from "@clearing/core/sync/fake-server";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import { createStore } from "@/data/store";
import { createSync, SAVED_KEY } from "./engine";
import { SyncError } from "./remote";
import type { Remote, SyncProblem } from "./remote";

const NOW = Date.parse("2027-01-05T20:00:00Z");
const note = (id: string, text = id, at = NOW): OwnWords => ({
  id,
  createdAt: at,
  updatedAt: at,
  kind: "rule",
  text,
  belief: null,
});

let clock: number;
let server: FakeServer;
/** Set to make every call fail this way. */
let broken: SyncProblem | null;
/** Set to make a deletion work, but its answer get lost. */
let loseReply: boolean;
let accountId: string;
let codeUsed: boolean;
let calls: string[];
let changeAppState: (state: string) => void;

const remote = (): Remote => {
  const go = async <T>(name: string, work: () => T | Promise<T>): Promise<T> => {
    calls.push(name);
    await new Promise((done) => setTimeout(done, 50)); // The network takes a moment.
    if (broken) throw new SyncError(broken);
    return work();
  };
  return {
    pull: (after, limit) => go("pull", () => server.pull(after, limit)),
    push: (rows) => go("push", () => server.push(rows)),
    sendCode: (email) => go(`sendCode ${email}`, () => void (codeUsed = false)),
    verifyCode: (email, code) =>
      go(`verifyCode ${code}`, () => {
        // Like the real one: each code works once.
        if (code !== "123456" || codeUsed) throw new SyncError("badCode");
        codeUsed = true;
        return { id: accountId, email };
      }),
    checkSignedIn: () => go("checkSignedIn", () => {}),
    signOut: (where) => go(`signOut ${where}`, () => {}),
    deleteRecords: () =>
      go("deleteRecords", () => {
        server.rows.clear();
        if (loseReply) throw new SyncError("offline");
      }),
    deleteAccount: () => go("deleteAccount", () => server.rows.clear()),
  };
};

const clearSession = jest.fn(async () => {});
async function openApp() {
  const store = createStore();
  await store.load();
  const open = jest.fn(async () => remote());
  const sync = createSync({ store, now: () => clock, open, clearSession });
  const started = sync.start();
  await jest.advanceTimersByTimeAsync(1000);
  await started;
  return { store, sync, open };
}
type App = Awaited<ReturnType<typeof openApp>>;
const settle = <T>(work: Promise<T>) =>
  Promise.all([work, jest.advanceTimersByTimeAsync(1000)]).then(([result]) => result);
async function signIn({ sync }: App, email = "ann@example.com") {
  await settle(sync.sendCode(email));
  return settle(sync.verifyCode("123 456"));
}
const online = () => [...server.rows.values()].filter((r) => !r.deleted).map((r) => r.id);

/** Another device on the same account. */
function tablet() {
  const store = createStore();
  let state: SyncState = newSyncState();
  return {
    store,
    sync: () =>
      runSync({
        server,
        getState: () => state,
        setState: (next) => void (state = next),
        getData: store.getData,
        commit: (changes) => store.commit(changes, { remote: true }),
        save: async () => {},
      }),
  };
}

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  clock = NOW;
  server = fakeServer(() => clock);
  broken = null;
  loseReply = false;
  accountId = "ann";
  calls = [];
  clearSession.mockClear();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
    changeAppState = listener as (state: string) => void;
    return { remove() {} } as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(() => jest.useRealTimers());

test("until someone signs in, the backend is never opened", async () => {
  const { store, sync, open } = await openApp();
  void store.commit([put("ownWords", note("a"))]);
  changeAppState("background");
  changeAppState("active");
  await jest.advanceTimersByTimeAsync(120_000);
  expect(open).not.toHaveBeenCalled();
  expect(clearSession).toHaveBeenCalled(); // One may be left from before the app was deleted.
  expect(sync.getStatus()).toMatchObject({ state: "signedOut", problem: null });
});

test("signing in copies what is here, then each change a few seconds after it is made", async () => {
  const app = await openApp();
  const { store, sync } = app;
  await store.commit([
    put("ownWords", note("a")),
    patchMain(store.getData(), "settings", { discreet: true }, NOW),
  ]);
  await settle(sync.sendCode(" ann@example.com "));
  expect(sync.getStatus()).toMatchObject({ state: "codeSent", email: "ann@example.com" });
  expect(await settle(sync.verifyCode("123 456"))).toBe(true);
  expect(sync.getStatus()).toMatchObject({ state: "upToDate", lastSyncedAt: NOW });
  expect(online()).toEqual(["a"]);

  void store.commit([put("ownWords", note("b"))]);
  void store.commit([remove("ownWords", "a")]);
  expect(online()).toEqual(["a"]);
  await jest.advanceTimersByTimeAsync(5000);
  expect(online()).toEqual(["b"]);
});

test("a change is sent at once when the app goes to the background", async () => {
  const app = await openApp();
  await signIn(app);
  void app.store.commit([put("ownWords", note("a"))]);
  changeAppState("background");
  await jest.advanceTimersByTimeAsync(500);
  expect(online()).toEqual(["a"]);
});

test("what another device wrote arrives on return to the app, and is not sent back", async () => {
  const app = await openApp();
  await signIn(app);
  const other = tablet();
  await other.store.commit([put("ownWords", note("a", "From the tablet"))]);
  await other.sync();
  const committed = jest.fn();
  app.store.onCommit(committed);
  clock += 5 * 60_000;
  calls = [];
  changeAppState("active");
  await jest.advanceTimersByTimeAsync(10_000);
  expect(app.store.getData().ownWords.a!.text).toBe("From the tablet");
  expect(committed).not.toHaveBeenCalled();
  expect(calls).toEqual(["pull"]);
  // And stays after a restart.
  expect((await openApp()).store.getData().ownWords.a!.text).toBe("From the tablet");
});

test("no connection: says so, keeps everything, and goes on by itself", async () => {
  const app = await openApp();
  await signIn(app);
  broken = "offline";
  void app.store.commit([put("ownWords", note("a"))]);
  await jest.advanceTimersByTimeAsync(5000);
  expect(app.sync.getStatus()).toMatchObject({ state: "offline", problem: "offline" });
  broken = null;
  await jest.advanceTimersByTimeAsync(61_000);
  expect(app.sync.getStatus().state).toBe("upToDate");
  expect(online()).toEqual(["a"]);
});

test("closing the app offline loses nothing, deletions included", async () => {
  const app = await openApp();
  await signIn(app);
  void app.store.commit([put("ownWords", note("a")), put("ownWords", note("b"))]);
  await jest.advanceTimersByTimeAsync(5000);
  broken = "offline";
  void app.store.commit([remove("ownWords", "a"), put("ownWords", note("c"))]);
  await jest.advanceTimersByTimeAsync(100);
  broken = null;
  const again = await openApp();
  expect(again.sync.getStatus()).toMatchObject({ state: "upToDate", email: "ann@example.com" });
  expect(online().sort()).toEqual(["b", "c"]);
});

test("mistakes while signing in are named, and can be tried again", async () => {
  const { sync } = await openApp();
  expect(await sync.sendCode("ann")).toBe(false);
  expect(sync.getStatus()).toMatchObject({ state: "signedOut", problem: "badEmail" });
  expect(calls).toEqual([]);
  broken = "tooManyTries";
  expect(await settle(sync.sendCode("ann@example.com"))).toBe(false);
  expect(sync.getStatus()).toMatchObject({ state: "signedOut", problem: "tooManyTries" });
  broken = null;
  await settle(sync.sendCode("ann@example.com"));
  expect(await settle(sync.verifyCode("999999"))).toBe(false);
  expect(sync.getStatus()).toMatchObject({ state: "codeSent", problem: "badCode" });
  sync.cancelCode();
  expect(sync.getStatus()).toMatchObject({ state: "signedOut", email: "ann@example.com" });
  await settle(sync.sendCode("ann@example.com"));
  expect(await settle(sync.verifyCode("123456"))).toBe(true);
});

test("pressing a button twice is the same as pressing it once", async () => {
  const { sync } = await openApp();
  const twice = (step: () => Promise<boolean>) => settle(Promise.all([step(), step()]));
  expect(await twice(() => sync.sendCode("ann@example.com"))).toEqual([true, true]);
  expect(await twice(() => sync.verifyCode("123456"))).toEqual([true, true]);
  expect(sync.getStatus()).toMatchObject({ state: "upToDate", problem: null });
  expect(await twice(sync.deleteAccount)).toEqual([true, true]);
  expect(calls.filter((c) => !/^p/.test(c))).toEqual([
    "sendCode ann@example.com",
    "verifyCode 123456",
    "deleteAccount",
  ]);
});

test("signing out works offline, keeps every record, and nothing more is copied", async () => {
  const app = await openApp();
  await signIn(app);
  void app.store.commit([put("ownWords", note("a"))]);
  await jest.advanceTimersByTimeAsync(5000);
  broken = "offline";
  const leaving = app.sync.signOut();
  await jest.advanceTimersByTimeAsync(0);
  expect(app.sync.getStatus().state).toBe("signedOut"); // At once, not after the network answers.
  await settle(leaving);
  expect(clearSession).toHaveBeenCalled();
  broken = null;
  void app.store.commit([put("ownWords", note("b"))]);
  await jest.advanceTimersByTimeAsync(60_000);
  expect(Object.keys(app.store.getData().ownWords)).toEqual(["a", "b"]);
  expect(online()).toEqual(["a"]);
  expect((await openApp()).sync.getStatus().state).toBe("signedOut");
});

test("signing out while a copy is running stops it", async () => {
  const app = await openApp();
  await signIn(app);
  const other = tablet();
  await other.store.commit([put("ownWords", note("late"))]);
  await other.sync();
  void app.sync.syncNow();
  await jest.advanceTimersByTimeAsync(10);
  await settle(app.sync.signOut());
  expect(app.store.getData().ownWords).toEqual({});
  expect(app.sync.getStatus().state).toBe("signedOut");
});

test("a different account is asked about before this device's records go into it", async () => {
  const app = await openApp();
  await app.store.commit([put("ownWords", note("ann's"))]);
  await signIn(app);
  await settle(app.sync.signOut());
  server = fakeServer(() => clock);
  accountId = "ben";
  expect(await signIn(app, "ben@example.com")).toBe(false);
  expect(app.sync.getStatus()).toMatchObject({ state: "problem", problem: "otherAccount" });
  await settle(app.sync.syncNow());
  expect(online()).toEqual([]);
  // Saying no leaves everything as it was, and asks again next time.
  await settle(app.sync.signOut());
  expect(await signIn(app, "ben@example.com")).toBe(false);
  await settle(app.sync.joinAccount());
  expect(online()).toEqual(["ann's"]);
  expect(app.sync.getStatus().state).toBe("upToDate");
});

test("someone who deleted their account and made a new one is not asked who they are", async () => {
  const app = await openApp();
  await app.store.commit([put("ownWords", note("a"))]);
  await signIn(app);
  await settle(app.sync.signOut());
  server = fakeServer(() => clock);
  accountId = "ann, again"; // Deleted from her other device. The address is still hers.
  expect(await signIn(app)).toBe(true);
  expect(online()).toEqual(["a"]);
});

test("deleting the account waits for a copy on its way, and keeps the records here", async () => {
  const app = await openApp();
  await signIn(app);
  void app.store.commit([put("ownWords", note("a"))]);
  await jest.advanceTimersByTimeAsync(4070); // The change is being sent.
  expect(calls.at(-1)).toBe("push");
  expect(await settle(app.sync.deleteAccount())).toBe(true);
  expect(calls.at(-1)).toBe("deleteAccount");
  expect(online()).toEqual([]);
  expect(app.sync.getStatus()).toMatchObject({ state: "signedOut", email: null });
  expect(app.store.getData().ownWords).toHaveProperty("a");
  expect(await AsyncStorage.getItem(SAVED_KEY)).toBeNull();
});

test("if the account could not be deleted, it says so and sync goes on", async () => {
  const app = await openApp();
  await signIn(app);
  broken = "server";
  expect(await settle(app.sync.deleteAccount())).toBe(false);
  expect(app.sync.getStatus()).toMatchObject({ state: "problem", problem: "server" });
  broken = null;
  void app.store.commit([put("ownWords", note("a"))]);
  await jest.advanceTimersByTimeAsync(5000);
  expect(online()).toEqual(["a"]);
});

test("deleting the online copy signs out the other devices first, so none can put it back", async () => {
  const app = await openApp();
  await app.store.commit([put("ownWords", note("a"))]);
  await signIn(app);
  calls = [];
  expect(await settle(app.sync.deleteOnlineCopy())).toBe(true);
  expect(calls).toEqual(["signOut others", "deleteRecords", "signOut here"]);
  expect(online()).toEqual([]);
  expect(app.sync.getStatus().state).toBe("signedOut");
  // Signing in again puts everything back, though this device had already copied it once.
  await signIn(app);
  expect(online()).toEqual(["a"]);
});

test("if nobody can tell whether the online copy was deleted, it is compared afresh", async () => {
  const app = await openApp();
  await app.store.commit([put("ownWords", note("a")), put("ownWords", note("b"))]);
  await signIn(app);
  void app.store.commit([remove("ownWords", "b")]);
  loseReply = true;
  expect(await settle(app.sync.deleteOnlineCopy())).toBe(false);
  expect(app.sync.getStatus()).toMatchObject({ state: "offline", problem: "offline" });
  // They leave it at that and close the app. "Up to date" has to be true.
  const again = await openApp();
  expect(again.sync.getStatus().state).toBe("upToDate");
  expect(online()).toEqual(["a"]);
  expect(Object.keys(again.store.getData().ownWords)).toEqual(["a"]);
});

test("a sign-in ended from elsewhere asks for a new code", async () => {
  const app = await openApp();
  await signIn(app);
  broken = "signedOut";
  await settle(app.sync.syncNow());
  expect(app.sync.getStatus()).toMatchObject({
    state: "signedOut",
    problem: "signedOut",
    email: "ann@example.com",
  });
});

/** As services/erase.ts does it. */
const erase = ({ store, sync }: App) => settle(Promise.all([sync.forget(), store.erase()]));

test("erasing everything on the device ends the sign-in and leaves the online copy", async () => {
  const app = await openApp();
  await app.store.commit([put("ownWords", note("a"))]);
  await signIn(app);
  await erase(app);
  expect(app.sync.getStatus()).toMatchObject({ state: "signedOut", email: null });
  expect(calls).toContain("signOut here");
  expect(clearSession).toHaveBeenCalled();
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
  expect(online()).toEqual(["a"]);
});

test("erasing also forgets a sign-in that never got to copying, and the address it was for", async () => {
  const app = await openApp();
  await app.store.commit([put("ownWords", note("a"))]);
  await signIn(app);
  await settle(app.sync.signOut());
  accountId = "ben";
  await signIn(app, "ben@example.com");
  expect(app.sync.getStatus().problem).toBe("otherAccount");
  clearSession.mockClear();
  await erase(app);
  expect(app.sync.getStatus()).toMatchObject({ state: "signedOut", problem: null, email: null });
  expect(clearSession).toHaveBeenCalled();

  await settle(app.sync.sendCode("cat@example.com"));
  expect(app.sync.getStatus()).toMatchObject({ state: "codeSent", email: "cat@example.com" });
  await erase(app);
  expect(app.sync.getStatus()).toMatchObject({ state: "signedOut", email: null });
});

test("erasing says so when the sign-in may still be here, and doesn't wait long for the server", async () => {
  const app = await openApp();
  await signIn(app);
  app.open.mockImplementationOnce(() => new Promise(() => {})); // Never answers.
  clearSession.mockRejectedValueOnce(new Error("locked"));
  const forgotten = app.sync.forget().then(
    () => "gone",
    () => "failed",
  );
  await jest.advanceTimersByTimeAsync(6000);
  expect(await forgotten).toBe("failed");
});

test("erasing ends the sign-in too when nothing was written yet", async () => {
  const app = await openApp();
  await signIn(app);
  await settle(Promise.all([app.store.erase(), app.sync.forget()]));
  expect(app.sync.getStatus().state).toBe("signedOut");
  await app.store.commit([put("ownWords", note("after"))]);
  await jest.advanceTimersByTimeAsync(10_000);
  expect(online()).toEqual([]);
  expect((await AsyncStorage.getAllKeys()).filter((k) => k === SAVED_KEY)).toEqual([]);
});

test("a sign-in that is answered after everything was erased doesn't sign in", async () => {
  const app = await openApp();
  void app.sync.sendCode("ann@example.com");
  await erase(app);
  expect(app.sync.getStatus()).toMatchObject({ state: "signedOut", email: null });

  await settle(app.sync.sendCode("ann@example.com"));
  const signingIn = app.sync.verifyCode("123456");
  await jest.advanceTimersByTimeAsync(10);
  clearSession.mockClear();
  await erase(app);
  expect(await signingIn).toBe(false);
  expect(app.sync.getStatus()).toMatchObject({ state: "signedOut", email: null });
  expect(clearSession).toHaveBeenCalledTimes(2); // The answer brought a sign-in with it.
  expect(await AsyncStorage.getAllKeys()).toEqual([]);

  // Nor does an account they were deleting come back when that fails.
  await signIn(app);
  broken = "offline";
  const deleting = app.sync.deleteAccount();
  await erase(app);
  expect(await deleting).toBe(false);
  expect(app.sync.getStatus()).toMatchObject({ state: "signedOut", problem: null, email: null });
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
});

test("a copy that arrives while everything is being erased is not written back", async () => {
  const app = await openApp();
  await app.store.commit([put("ownWords", note("a"))]);
  await signIn(app);
  const other = tablet();
  await other.store.commit([put("ownWords", note("late"))]);
  await other.sync();
  const multiRemove = jest.mocked(AsyncStorage.multiRemove);
  const removeAll = multiRemove.getMockImplementation()!;
  multiRemove.mockImplementationOnce(async (keys) => {
    await removeAll(keys);
    await new Promise((done) => setTimeout(done, 200)); // A slow phone.
  });
  void app.sync.syncNow();
  await erase(app);
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
  expect(app.store.getData().ownWords).toEqual({});
});
