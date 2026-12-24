import { fromWhere, saysWhere, theThing } from "./naming";

const named = (text: string) => {
  const { name, many } = theThing(text);
  return `${many ? "Are" : "Is"} ${name} gone?`;
};

test.each([
  ["Jars and lids", "Are the jars and lids gone?"],
  ["old towels", "Are the old towels gone?"],
  ["a lamp", "Is the lamp gone?"],
  ["One dress", "Is the dress gone?"],
  ["Two dresses", "Are the two dresses gone?"],
  ["the candles and two dresses", "Are the candles and two dresses gone?"],
  ["Box of papers", "Is the box of papers gone?"],
  ["2 boxes of papers", "Are the 2 boxes of papers gone?"],
  ["my old coat", "Is your old coat gone?"],
  ["Dad’s shirts", "Are Dad’s shirts gone?"],
  ["Mom's dress", "Is Mom's dress gone?"],
  ["Christmas lights", "Are the Christmas lights gone?"],
  ["TV", "Is the TV gone?"],
  ["Nike Air shoes", "Are the Nike Air shoes gone?"],
  ["Clothes", "Are the clothes gone?"],
  ["some china", "Is the china gone?"],
  ["Everything on the desk", "Is everything on the desk gone?"],
  ["rags.", "Are the rags gone?"],
  // More than a name stays as they wrote it.
  ["boots, a lamp and a face thing. $140", "Are “boots, a lamp and a face thing. $140” gone?"],
])("%s", (text, question) => {
  expect(named(text)).toBe(question);
});

test("a box or a pile can be called by where it was", () => {
  expect(["From beside the bed", "Under the sink", "Travel books"].map(saysWhere)).toEqual([
    true,
    true,
    false,
  ]);
  expect(fromWhere("From beside the bed")).toBe("from beside the bed");
  expect(fromWhere("Under the sink")).toBe("from under the sink");
});
