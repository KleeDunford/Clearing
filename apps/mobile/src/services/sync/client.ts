/**
 * The Supabase side of sync. Loaded only when sync is set up and someone uses it: see index.ts.
 * The functions it calls are in supabase/.
 */
import "react-native-url-polyfill/auto";
import type { PullResult, PushResult } from "@clearing/core";
import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { SyncError } from "./remote";
import type { Remote, SyncProblem } from "./remote";
import { SESSION_KEY, sessionStorage } from "./session-storage";

const TIMEOUT_MS = 30_000;

/** A connection that never answers, or stops half-way through the answer, counts as none. */
const fetchWithTimeout: typeof fetch = async (input, init) => {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const answer = await fetch(input, { ...init, signal: stop.signal });
    const { status, statusText, headers } = answer;
    return new Response((await answer.text()) || null, { status, statusText, headers });
  } finally {
    clearTimeout(timer);
  }
};

const BY_CODE: Record<string, SyncProblem> = {
  otp_expired: "badCode",
  email_address_invalid: "badEmail",
  validation_failed: "badEmail",
  over_email_send_rate_limit: "tooManyTries",
  over_request_rate_limit: "tooManyTries",
  CL001: "full", // push_records: the account is full
  CL002: "signedOut", // push_records: signed out from another device, or the account is gone
};
/** `status` is 0 when there was no answer at all. */
function problemOf(error: { code?: string }, status = 0): SyncError {
  const known = error.code && BY_CODE[error.code];
  if (known) return new SyncError(known);
  if (status === 0) return new SyncError("offline");
  if (status === 429) return new SyncError("tooManyTries");
  return new SyncError(status === 401 ? "signedOut" : "server");
}

export function connect(url: string, key: string): Remote {
  const client = createClient(url, key, {
    auth: {
      storage: sessionStorage,
      storageKey: SESSION_KEY,
      // Each request renews the sign-in when it needs to. No timer running in the background.
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: fetchWithTimeout },
  });
  const { auth } = client;

  async function checkSignedIn() {
    const { data, error } = await auth.getSession();
    if (data.session) return;
    if (error && isAuthRetryableFetchError(error)) throw problemOf({}, error.status);
    throw new SyncError("signedOut");
  }
  async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
    await checkSignedIn();
    const { data, error, status } = await client.rpc(name, args);
    if (error) throw problemOf(error, status);
    return data as T;
  }

  return {
    checkSignedIn,
    async sendCode(email) {
      const { error } = await auth.signInWithOtp({ email });
      if (error) throw problemOf(error, error.status);
    },
    async verifyCode(email, code) {
      const { data, error } = await auth.verifyOtp({ email, token: code, type: "email" });
      if (error) throw problemOf(error, error.status);
      if (!data.user) throw new SyncError("server");
      return { id: data.user.id, email: data.user.email ?? email };
    },
    async signOut(where) {
      const { error } = await auth.signOut({ scope: where === "here" ? "local" : "others" });
      if (error) throw problemOf(error, error.status);
    },
    pull: (after, limit) => call<PullResult>("pull_records", { p_after: after, p_limit: limit }),
    push: (rows) => call<PushResult>("push_records", { p_rows: rows }),
    deleteRecords: () => call("delete_my_records"),
    async deleteAccount() {
      await checkSignedIn();
      const { error } = await client.functions.invoke("delete-account", { method: "POST" });
      if (error) throw problemOf({}, (error.context as Response | undefined)?.status);
    },
  };
}
