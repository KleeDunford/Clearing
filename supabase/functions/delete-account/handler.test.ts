import assert from "node:assert/strict";
import { test } from "node:test";
import { handle } from "./handler.ts";

const people = new Map([["ann-token", "ann"]]);
const run = async (init: RequestInit, fail = false) => {
  const deleted: string[] = [];
  const res = await handle(new Request("https://x.test/delete-account", init), {
    whoHas: async (token) => people.get(token) ?? null,
    delete: async (id) => {
      if (fail) throw new Error("auth is down");
      deleted.push(id);
    },
  });
  return { status: res.status, deleted, body: await res.text() };
};
const as = (authorization: string, body?: string) => ({
  method: "POST",
  headers: { authorization },
  body,
});

test("deletes the caller's own account", async () => {
  assert.deepEqual((await run(as("Bearer ann-token"))).deleted, ["ann"]);
});

test("whatever the request asks for, only the token decides whose account it is", async () => {
  assert.deepEqual((await run(as("Bearer ann-token", '{"user_id":"ben"}'))).deleted, ["ann"]);
});

test("turns away a missing, wrong or odd token", async () => {
  for (const header of ["", "Bearer", "Bearer nobody", "Basic ann-token", "ann-token"]) {
    const { status, deleted } = await run(as(header));
    assert.equal(status, 401);
    assert.deepEqual(deleted, []);
  }
});

test("only POST deletes; a browser's check before it is answered", async () => {
  assert.equal(
    (await run({ method: "GET", headers: { authorization: "Bearer ann-token" } })).status,
    405,
  );
  assert.equal((await run({ method: "OPTIONS" })).status, 204);
});

test("says so when nothing was deleted, without details", async (t) => {
  t.mock.method(console, "error", () => {});
  const { status, body } = await run(as("Bearer ann-token"), true);
  assert.equal(status, 500);
  assert.doesNotMatch(body, /auth is down/);
});
