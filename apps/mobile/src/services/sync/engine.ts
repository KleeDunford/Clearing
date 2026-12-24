/**
 * Optional sync, as one person on one device sees it: signing in with a code, copying changes
 * after they are made, and stopping again. What is sent and how versions are combined is decided
 * in @clearing/core (sync/); the talking is done by client.ts.
 *
 * Nothing on this device is ever deleted by signing out or by deleting the account.
 */
import {
  newSyncState,
  NewerVersionError,
  noteCommit,
  PORTABLE,
  recoverSync,
  runSync,
} from "@clearing/core";
import type { Data, Ms, SyncState } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import type { Store } from "@/data/store";
import { SyncError } from "./remote";
import type { Account, Remote, SyncProblem, SyncStatus } from "./remote";

/** Starts with "clearing", so erasing everything on the device erases this too. */
export const SAVED_KEY = "clearing/sync";
/** Long enough that one evening's writing goes in a few trips, short enough not to be forgotten. */
const AFTER_COMMIT_MS = 4_000;
const RETRY_MS = 60_000;
/** How long erasing waits for the server to hear of it. The sign-in here goes either way. */
const GOODBYE_MS = 5_000;
/** Coming back to the app sooner than this doesn't ask again. */
const FRESH_MS = 60_000;

interface Saved {
  /** The account this device's records were last copied to. Kept after signing out. */
  account: Account;
  signedIn: boolean;
  lastSyncedAt: Ms | null;
  state: SyncState;
}

interface Deps {
  store: Store;
  now: () => Ms;
  open: () => Promise<Remote>;
  clearSession: () => Promise<void>;
}

/** Thrown to leave a sync that no longer matters: the person signed out while it ran. */
class Stopped extends Error {}

/** A second press while the first is still working is the same request, not another one. */
function once<A extends unknown[]>(step: (...args: A) => Promise<boolean>): typeof step {
  let running: Promise<boolean> | null = null;
  return (...args) => (running ??= step(...args).finally(() => (running = null)));
}

const isEmpty = (data: Data) => PORTABLE.every((c) => Object.keys(data[c]).length === 0);

const SIGNED_OUT: SyncStatus = {
  state: "signedOut",
  problem: null,
  email: null,
  lastSyncedAt: null,
  notCopied: 0,
};

export function createSync({ store, now, open, clearSession }: Deps) {
  let status = SIGNED_OUT;
  let state = newSyncState();
  /** Set while signed in and copying. */
  let account: Account | null = null;
  /** Signed in, but waiting for an answer to "otherAccount". */
  let held: Account | null = null;
  let running: Promise<void> | null = null;
  let again = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  /** How many times everything was erased, so that an answer to something asked before is let go. */
  let forgotten = 0;
  const listeners = new Set<() => void>();

  const set = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch };
    listeners.forEach((l) => l());
  };
  const problemOf = (error: unknown): SyncProblem => {
    if (error instanceof SyncError) return error.problem;
    if (error instanceof NewerVersionError) return "updateApp";
    if (__DEV__) console.warn("Sync:", error);
    return "server";
  };

  async function save(about = account) {
    // If the records themselves didn't reach storage, neither may the note that says we have them.
    const { saveFailed, durable } = store.getState();
    if (!about || saveFailed || !durable) return;
    const { lastSyncedAt } = status;
    const saved: Saved = { account: about, signedIn: about === account, lastSyncedAt, state };
    try {
      await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {
      // Out of room. Everything is still right in memory, and is read again next time.
    }
  }

  async function readSaved(): Promise<Saved | null> {
    try {
      return JSON.parse((await AsyncStorage.getItem(SAVED_KEY)) ?? "null") as Saved | null;
    } catch {
      return null; // Signed out, then. Signing in again compares everything, so nothing is lost.
    }
  }

  function later(ms: number) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void sync(), ms);
  }
  function calm() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  /** Copies in both directions. Safe to call at any time; one runs at once. */
  function sync(): Promise<void> {
    calm();
    if (!account) return Promise.resolve();
    if (running) {
      again = true;
      return running;
    }
    running = round(account).finally(() => {
      running = null;
      if (!again) return;
      again = false;
      return sync();
    });
    return running;
  }

  async function round(mine: Account) {
    const still = async <T>(work: Promise<T>): Promise<T> => {
      const result = await work;
      if (account !== mine) throw new Stopped();
      return result;
    };
    set({ state: "syncing", problem: null });
    try {
      const remote = await still(open());
      await runSync({
        server: {
          pull: (after, limit) => still(remote.pull(after, limit)),
          push: (rows) => still(remote.push(rows)),
        },
        getState: () => state,
        setState: (next) => void (state = next),
        getData: store.getData,
        commit: (changes) => still(store.commit(changes, { remote: true })),
        save: () => still(save()),
      });
      const notCopied = Object.keys(state.refused).length;
      set({ state: "upToDate", lastSyncedAt: now(), notCopied });
      await save();
    } catch (error) {
      if (error instanceof Stopped || account !== mine) return;
      const problem = problemOf(error);
      if (problem === "signedOut") {
        await stop();
        set({ problem, email: mine.email });
        await clearSession().catch(() => {});
      } else {
        set({ state: problem === "offline" ? "offline" : "problem", problem });
        if (problem === "offline") later(RETRY_MS);
      }
    }
  }

  /** Stops copying. Remembers whose records these are, unless told to forget. */
  async function stop(remember = true) {
    const mine = account; // Not `held`: that account never got these records.
    calm();
    account = held = null;
    state = newSyncState();
    set(SIGNED_OUT);
    if (remember) await save(mine);
    else await AsyncStorage.removeItem(SAVED_KEY).catch(() => {});
  }

  /** Ends the sign-in on the server too, if it can be reached. */
  const endSession = () =>
    open()
      .then((remote) => remote.signOut("here"))
      .catch(() => {});

  async function signOut() {
    await stop();
    await endSession();
    // With no connection the sign-in may still be here. Someone may also have signed in meanwhile.
    if (!account && !held) await clearSession().catch(() => {});
  }

  async function begin(who: Account) {
    held = null;
    account = who;
    // Compare everything with the account afresh, whatever happened while signed out.
    state = newSyncState();
    set({ email: who.email, lastSyncedAt: null, notCopied: 0 });
    await save();
    void sync();
  }

  /** A step the person asked for. True if it worked; if not, `status.problem` says why. */
  async function attempt(work: (remote: Remote) => Promise<void>): Promise<boolean> {
    const before = forgotten;
    set({ problem: null });
    try {
      await work(await open());
      return before === forgotten;
    } catch (error) {
      if (before === forgotten) set({ problem: problemOf(error) });
      return false;
    }
  }

  /** Something that ends with being signed out. Copying pauses, and goes on if it fails. */
  async function leave(work: (remote: Remote) => Promise<void>, remember: boolean) {
    const mine = account;
    const before = forgotten;
    if (!mine) return false;
    account = null;
    calm();
    set({ state: "syncing" });
    await running; // A push still on its way must not arrive after the deletion.
    const left = before === forgotten && (await attempt(work));
    if (before !== forgotten) return false;
    const { problem } = status;
    account = mine;
    if (left || problem === "signedOut") {
      await stop(remember || !left);
      await clearSession().catch(() => {});
      if (!left) set({ problem, email: mine.email });
    } else {
      // It may have worked, and only the answer got lost. Compare everything again.
      state = { ...newSyncState(), gone: state.gone };
      await save();
      set({ state: problem === "offline" ? "offline" : "problem" });
      if (problem === "offline") later(RETRY_MS);
    }
    return left;
  }

  return {
    getStatus: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    /** Once, after the records have loaded. Goes on where it was if the person is signed in. */
    async start() {
      store.onCommit((changes) => {
        if (!account) return;
        const step = noteCommit(state, changes, now());
        state = step.state;
        void store.commit(step.changes, { remote: true });
        if (changes.some((c) => c.value === null)) void save();
        if (changes.some((c) => PORTABLE.includes(c.collection))) later(AFTER_COMMIT_MS);
      });
      AppState.addEventListener("change", (next) => {
        if (next !== "active") {
          if (timer && status.state !== "offline") void sync(); // Before the phone puts us to sleep.
        } else if (status.state !== "upToDate" || now() - (status.lastSyncedAt ?? 0) > FRESH_MS) {
          void sync();
        }
      });
      const saved = await readSaved();
      // An iPhone keeps a sign-in after the app is deleted. Put back, the app starts without it.
      if (!saved?.signedIn) return void clearSession().catch(() => {});
      account = saved.account;
      state = recoverSync({ ...newSyncState(), ...saved.state }, store.getData());
      set({ email: account.email, lastSyncedAt: saved.lastSyncedAt });
      await sync();
    },

    /** Emails a six-digit code. The first one also makes the account. */
    sendCode: once(async (address: string) => {
      if (account) return false;
      const email = address.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        set({ problem: "badEmail" });
        return false;
      }
      const sent = await attempt((remote) => remote.sendCode(email));
      if (sent) set({ state: "codeSent", email });
      return sent;
    }),

    /** Signs in with the code and starts copying. */
    verifyCode: once(async (typed: string) => {
      const { email } = status;
      const since = forgotten;
      if (status.state !== "codeSent" || !email) return false;
      return attempt(async (remote) => {
        const who = await remote.verifyCode(email, typed.replace(/\D/g, ""));
        const before = (await readSaved())?.account;
        if (since !== forgotten) {
          await remote.signOut("here").catch(() => {});
          return clearSession();
        }
        // The same address with another id: they deleted their account and came back.
        const known = !before || before.id === who.id || before.email === who.email;
        if (known || isEmpty(store.getData())) return begin(who);
        held = who;
        set({ state: "problem", email: who.email });
        throw new SyncError("otherAccount");
      });
    }),

    /** The answer to "otherAccount": yes, put this device's records in this account too. */
    async joinAccount(): Promise<void> {
      if (held) await begin(held);
    },

    /** Back to the email address, for a typing mistake. */
    cancelCode() {
      if (status.state === "codeSent") set({ state: "signedOut", problem: null });
    },

    syncNow: sync,

    /** Works offline. Everything stays on this device, and in the online copy. */
    signOut,

    /**
     * For "Erase everything". The sign-in goes, and so does an address waiting for its code, or an
     * account waiting for an answer; the online copy stays. Copying has stopped by the time this
     * returns its promise. Fails if the sign-in may still be here.
     */
    async forget(): Promise<void> {
      const signedIn = account ?? held;
      forgotten++;
      await stop(false);
      if (signedIn) {
        const enough = new Promise((done) => setTimeout(done, GOODBYE_MS));
        await Promise.race([endSession(), enough]);
      }
      await clearSession();
    },

    /** Signs out the other devices, so none of them puts the copy back, and then deletes it. */
    deleteOnlineCopy: once(() =>
      leave(async (remote) => {
        await remote.signOut("others");
        await remote.deleteRecords();
        await remote.signOut("here").catch(() => {});
      }, true),
    ),

    /** Deletes the account and its online copy. Everything stays on this device. */
    deleteAccount: once(() => leave((remote) => remote.deleteAccount(), false)),
  };
}
