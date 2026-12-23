/**
 * Optional sync. The Account screen uses everything here; nothing else needs to know about it.
 *
 * Without the two EXPO_PUBLIC_SUPABASE_ values in the build, `isSyncConfigured` is false, nothing
 * here does anything, and the Supabase library is never loaded. docs/backend/README.md has the
 * steps to turn it on.
 */
import { useSyncExternalStore } from "react";
import { store } from "@/data/store";
import { now } from "@/services/clock";
import { createSync } from "./engine";
import { SyncError } from "./remote";
import type { Remote, SyncStatus } from "./remote";
import { clearSession } from "./session-storage";

export type { SyncProblem, SyncStatus } from "./remote";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const isSyncConfigured = !!url && !!key;

// The value is written out here, not `url`, so that a build without it leaves the library out.
const loadClient = process.env.EXPO_PUBLIC_SUPABASE_URL ? () => import("./client") : null;

let remote: Remote | null = null;
async function open(): Promise<Remote> {
  if (!url || !key || !loadClient) throw new Error("Sync is not set up in this build");
  if (!remote) {
    // In a browser this is a separate download, so it needs a connection the first time.
    const client = await loadClient().catch(() => {
      throw new SyncError("offline");
    });
    remote ??= client.connect(url, key);
  }
  return remote;
}

const sync = createSync({ store, now, open, clearSession });

/** Once, after the records have loaded. */
export function startSync(): void {
  if (isSyncConfigured) void sync.start();
}

/** Part of "Erase everything". A build without an online copy has nobody to sign out. */
export const forgetAccount = (): Promise<void> =>
  isSyncConfigured ? sync.forget() : Promise.resolve();

/** Where sync stands, kept up to date. */
export function useSync(): SyncStatus {
  return useSyncExternalStore(sync.subscribe, sync.getStatus, sync.getStatus);
}

export const {
  sendCode,
  verifyCode,
  cancelCode,
  joinAccount,
  syncNow,
  signOut,
  deleteOnlineCopy,
  deleteAccount,
} = sync;
