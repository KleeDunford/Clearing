/** What the sync engine needs from a backend. client.ts is the real one; tests use a fake. */
import type { Ms, SyncServer } from "@clearing/core";

export type SyncProblem =
  | "offline" // no connection
  | "badEmail" // not an email address
  | "badCode" // wrong, used or older than an hour
  | "tooManyTries" // the server asks to wait a minute
  | "signedOut" // the sign-in ended: signed out from another device, or the account is gone
  | "otherAccount" // this device holds records from a different account: see joinAccount
  | "updateApp" // another device runs a newer Clearing
  | "full" // the account reached its limit
  | "server"; // anything else: try later

export class SyncError extends Error {
  constructor(readonly problem: SyncProblem) {
    super(problem);
  }
}

export interface Account {
  id: string;
  email: string;
}

/** Every call may throw a SyncError. */
export interface Remote extends SyncServer {
  sendCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<Account>;
  /** Throws "signedOut" if the saved sign-in no longer works. */
  checkSignedIn(): Promise<void>;
  /** Ends the sign-in on this device, or on all the others. */
  signOut(where: "here" | "others"): Promise<void>;
  deleteRecords(): Promise<void>;
  deleteAccount(): Promise<void>;
}

export interface SyncStatus {
  /**
   * signedOut   nothing is copied. `problem` may say why, or why the last try to sign in failed
   * codeSent    waiting for the code sent to `email`. `problem` may be "badCode"
   * syncing     working
   * upToDate    everything here is in the online copy too
   * offline     will go on by itself when there is a connection
   * problem     signed in, but `problem` stops it
   */
  state: "signedOut" | "codeSent" | "syncing" | "upToDate" | "offline" | "problem";
  problem: SyncProblem | null;
  /** The account's address, or the one the code went to. */
  email: string | null;
  lastSyncedAt: Ms | null;
  /**
   * Records with changes the online copy doesn't have, though everything else went through: too
   * long for it, or last written by a newer Clearing. They are safe on this device.
   */
  notCopied: number;
}
