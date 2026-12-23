/**
 * The one place data changes. Core rules return `Change[]`; `commit` applies them in memory at
 * once and saves them in order. A failed save keeps the change on screen, sets `saveFailed`, and
 * is tried again with the next commit or `retry()`.
 */
import { applyChanges, emptyData } from "@clearing/core";
import type { Change, Data } from "@clearing/core";
import { eraseEverything, loadAll, saveChanges, unreadCount } from "./storage";

export interface StoreState {
  data: Data;
  ready: boolean;
  durable: boolean;
  /** How many saved records couldn't be read. They are left where they are, and so are the photos. */
  unreadable: number;
  saveFailed: boolean;
}
export type CommitListener = (changes: readonly Change[]) => void;

export function createStore() {
  let state: StoreState = {
    data: emptyData(),
    ready: false,
    durable: true,
    unreadable: 0,
    saveFailed: false,
  };
  let unsaved: Change[] = [];
  let saving: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();
  const commitListeners = new Set<CommitListener>();

  const set = (patch: Partial<StoreState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };

  const flush = () => {
    saving = saving.then(async () => {
      const batch = unsaved;
      if (!batch.length || !state.durable) return;
      unsaved = [];
      try {
        await saveChanges(batch);
        const unreadable = unreadCount();
        if (state.saveFailed || state.unreadable !== unreadable)
          set({ saveFailed: false, unreadable });
      } catch {
        unsaved = [...batch, ...unsaved];
        set({ saveFailed: true });
      }
    });
    return saving;
  };

  return {
    getState: () => state,
    getData: () => state.data,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Called after every local commit (not after remote changes). Used by reminders and sync. */
    onCommit(listener: CommitListener) {
      commitListeners.add(listener);
      return () => void commitListeners.delete(listener);
    },
    async load() {
      const { data, durable } = await loadAll();
      set({ data, durable, unreadable: unreadCount(), ready: true });
    },
    /** Applies and saves. Resolves once saved, or once the save has failed and is queued. */
    commit(changes: readonly Change[], options: { remote?: boolean } = {}): Promise<void> {
      if (!changes.length) return Promise.resolve();
      unsaved.push(...changes);
      set({ data: applyChanges(state.data, changes) });
      if (!options.remote) commitListeners.forEach((l) => l(changes));
      return flush();
    },
    retry: flush,
    async erase() {
      const { data } = state;
      // Emptied first, so that sync stops, and can't save a record again while they are deleted.
      set({ data: emptyData() });
      try {
        await saving;
        unsaved = [];
        if (state.durable) await eraseEverything();
      } catch (error) {
        set({ data });
        throw error;
      }
      set({ unreadable: 0, saveFailed: false });
    },
  };
}

export type Store = ReturnType<typeof createStore>;
export const store = createStore();
