/** The real Supabase library against a made-up server, to check what is asked and what is understood. */
import { connect } from "./client";
import type { SyncProblem } from "./remote";

jest.mock("./session-storage", () => {
  const kept = new Map<string, string>();
  return {
    SESSION_KEY: "clearing.session",
    sessionStorage: {
      getItem: async (key: string) => kept.get(key) ?? null,
      setItem: async (key: string, value: string) => void kept.set(key, value),
      removeItem: async (key: string) => void kept.delete(key),
    },
  };
});

const token = (part: object) => btoa(JSON.stringify(part)).replace(/=+$/, "");
const session = (expiresIn: number) => {
  const exp = Math.floor(Date.now() / 1000) + expiresIn;
  return {
    access_token: `${token({ alg: "HS256" })}.${token({ sub: "ann", exp })}.c2ln`,
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: expiresIn,
    expires_at: exp,
    user: { id: "ann", email: "ann@example.com", app_metadata: {}, user_metadata: {}, aud: "" },
  };
};

type Answer = [status: number, body: unknown] | "no connection" | "stops half-way";
let answers: Record<string, Answer>;
let asked: { path: string; body: unknown; auth: string | undefined }[];
const realFetch = globalThis.fetch;

beforeEach(() => {
  asked = [];
  answers = { "/auth/v1/otp": [200, {}], "/auth/v1/verify": [200, session(3600)] };
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    const headers = new Headers(init.headers);
    asked.push({
      path,
      body: init.body ? JSON.parse(String(init.body)) : null,
      auth: headers.get("authorization") ?? undefined,
    });
    const answer = answers[path];
    if (!answer || answer === "no connection") throw new TypeError("Network request failed");
    if (answer === "stops half-way") {
      const text = () =>
        new Promise((_, fail) => init.signal!.addEventListener("abort", () => fail(new Error())));
      return { status: 200, headers: new Headers(), text };
    }
    return new Response(answer[1] ? JSON.stringify(answer[1]) : null, {
      status: answer[0],
      headers: { "content-type": "application/json", "x-supabase-api-version": "2024-01-01" },
    });
  }) as typeof fetch;
});
afterEach(() => void (globalThis.fetch = realFetch));

const open = () => connect("https://test.supabase.co", "publishable-key");
async function signedIn(expiresIn = 3600) {
  answers["/auth/v1/verify"] = [200, session(expiresIn)];
  const remote = open();
  await remote.verifyCode("ann@example.com", "123456");
  asked = [];
  return remote;
}
const problem = async (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: { problem?: SyncProblem }) => error.problem,
  );

test("signs in with an emailed code", async () => {
  const remote = open();
  await remote.sendCode("ann@example.com");
  expect(await remote.verifyCode("ann@example.com", "123456")).toEqual({
    id: "ann",
    email: "ann@example.com",
  });
  expect(asked.map((a) => a.path)).toEqual(["/auth/v1/otp", "/auth/v1/verify"]);
  expect(asked[0]!.body).toMatchObject({ email: "ann@example.com", create_user: true });
  expect(asked[1]!.body).toMatchObject({ token: "123456", type: "email" });
});

test("calls the functions of the migration, as the person", async () => {
  const remote = await signedIn();
  answers["/rest/v1/rpc/pull_records"] = [200, { rows: [], cursor: 4, now: 1 }];
  answers["/rest/v1/rpc/push_records"] = [200, { results: [], before: 0, cursor: 0, now: 1 }];
  answers["/rest/v1/rpc/delete_my_records"] = [200, 3];
  answers["/functions/v1/delete-account"] = [200, { deleted: true }];
  expect(await remote.pull(3, 500)).toEqual({ rows: [], cursor: 4, now: 1 });
  await remote.push([]);
  await remote.deleteRecords();
  await remote.deleteAccount();
  expect(asked.map((a) => a.body)).toEqual([
    { p_after: 3, p_limit: 500 },
    { p_rows: [] },
    expect.anything(),
    null,
  ]);
  for (const { auth } of asked) expect(auth).toMatch(/^Bearer .+\.c2ln$/);
});

test("says what went wrong in terms a screen can use", async () => {
  const remote = open();
  const asking = async (answer: Answer) => {
    answers["/auth/v1/otp"] = answer;
    return problem(remote.sendCode("ann@example.com"));
  };
  expect(await asking("no connection")).toBe("offline");
  expect(await asking([429, { code: "over_email_send_rate_limit", msg: "" }])).toBe("tooManyTries");
  expect(await asking([400, { code: "email_address_invalid", msg: "" }])).toBe("badEmail");
  expect(await asking([500, { code: "unexpected_failure", msg: "" }])).toBe("server");
  answers["/auth/v1/verify"] = [403, { code: "otp_expired", msg: "" }];
  expect(await problem(remote.verifyCode("ann@example.com", "1"))).toBe("badCode");

  const signed = await signedIn();
  const pushing = async (answer: Answer) => {
    answers["/rest/v1/rpc/push_records"] = answer;
    return problem(signed.push([]));
  };
  expect(await pushing("no connection")).toBe("offline");
  expect(await pushing([401, { code: "PGRST301", message: "JWT expired" }])).toBe("signedOut");
  expect(await pushing([400, { code: "CL002", message: "Not signed in" }])).toBe("signedOut");
  expect(await pushing([400, { code: "CL001", message: "full" }])).toBe("full");
  expect(await pushing([404, { code: "PGRST202", message: "no function" }])).toBe("server");
  answers["/functions/v1/delete-account"] = [500, { error: "no" }];
  expect(await problem(signed.deleteAccount())).toBe("server");
  answers["/functions/v1/delete-account"] = "no connection";
  expect(await problem(signed.deleteAccount())).toBe("offline");
});

test("an old sign-in is renewed; without a connection the person stays signed in", async () => {
  const remote = await signedIn(-10);
  jest.useFakeTimers();
  try {
    answers["/auth/v1/token"] = "no connection";
    const offline = problem(remote.checkSignedIn());
    await jest.advanceTimersByTimeAsync(60_000); // The library tries a few times by itself.
    expect(await offline).toBe("offline");
    await jest.advanceTimersByTimeAsync(60_000);
    answers["/auth/v1/token"] = [200, session(3600)];
    expect(await problem(remote.checkSignedIn())).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

test("an answer that stops half-way counts as no connection, instead of waiting for ever", async () => {
  const remote = await signedIn();
  answers["/rest/v1/rpc/pull_records"] = "stops half-way";
  jest.useFakeTimers();
  try {
    const pulling = problem(remote.pull(0, 1));
    await jest.advanceTimersByTimeAsync(60_000);
    expect(await pulling).toBe("offline");
  } finally {
    jest.useRealTimers();
  }
});

test("signing out the other devices keeps this one, and says so if it didn't work", async () => {
  const remote = await signedIn();
  expect(await problem(remote.signOut("others"))).toBe("offline");
  answers["/auth/v1/logout"] = [204, null];
  await remote.signOut("others");
  await remote.checkSignedIn();
  await remote.signOut("here");
  expect(await problem(remote.checkSignedIn())).toBe("signedOut");
});

test("a sign-in that was ended elsewhere is over", async () => {
  const remote = await signedIn(-10);
  answers["/auth/v1/token"] = [400, { code: "refresh_token_not_found", msg: "" }];
  expect(await problem(remote.pull(0, 1))).toBe("signedOut");
});
