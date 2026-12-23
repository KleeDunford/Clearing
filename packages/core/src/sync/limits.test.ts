/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PORTABLE } from "../backup";
import { BATCH, PAGE } from ".";

const sql = readFileSync(
  join(__dirname, "../../../../supabase/migrations/20261223000000_records.sql"),
  "utf8",
);

test("the database takes exactly the collections the app sends", () => {
  const listed = /collection in \(([^)]+)\)/.exec(sql)![1]!;
  expect(listed.match(/\w+/g)!.sort()).toEqual([...PORTABLE].sort());
});

test("the app never asks for more than the functions allow", () => {
  expect(sql).toContain(`least(p_limit, ${PAGE})`);
  expect(BATCH).toBeLessThanOrEqual(500);
});
