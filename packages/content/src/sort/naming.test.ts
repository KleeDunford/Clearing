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
  // One of several is one, and stays what they said.
  ["one of my coats", "Is one of your coats gone?"],
  ["one of the lamps", "Is one of the lamps gone?"],
  ["another one of my lamps", "Is another one of your lamps gone?"],
  ["two of the lamps", "Are two of the lamps gone?"],
  ["some of my shirts", "Are some of your shirts gone?"],
  ["the rest of the books", "Are the rest of the books gone?"],
  ["most of the paper", "Is most of the paper gone?"],
  ["another lamp", "Is another lamp gone?"],
  ["all my books", "Are all your books gone?"],
  // The app points at what they counted loosely.
  ["a few books", "Are the books gone?"],
  ["lots of paper", "Is the paper gone?"],
  ["some old towels", "Are the old towels gone?"],
  ["a couple of chairs", "Are the chairs gone?"],
  ["a bunch of keys", "Are the keys gone?"],
  ["a dozen mugs", "Are the dozen mugs gone?"],
  ["the box from Mom", "Is the box from Mom gone?"],
  ["the box from my mom", "Is the box from your mom gone?"],
  ["Everything from my desk", "Is everything from your desk gone?"],
  ["the hat and the scarf", "Are the hat and the scarf gone?"],
  ["men’s shirts", "Are the men’s shirts gone?"],
  ["skis", "Are the skis gone?"],
  ["news", "Is the news gone?"],
  ["off-white shirt", "Is the off-white shirt gone?"],
  ["glasses", "Are the glasses gone?"],
  ["boxes upstairs", "Are the boxes upstairs gone?"],
  // More than a name stays as they wrote it.
  ["boots, a lamp and a face thing. $140", "Are “boots, a lamp and a face thing. $140” gone?"],
])("%s", (text, question) => {
  expect(named(text)).toBe(question);
});

// Not a name, or none that says whether it is one thing or many: their words, as they typed them.
test.each([
  "One more lamp",
  "too many shoes",
  "more books",
  "hat and scarf",
  "salt and pepper shaker",
  "10 year old computer",
  "two sheep",
  "clothes hamper",
  "stuff I don't need",
  "the dress I never wore",
  "from the garage",
  "From Mom",
  "for Goodwill",
  "give to Joe",
  "it's broken",
  "Neighbor’s chair",
  "Mom and Dad’s things",
  "coat - blue",
  "the “good” china",
  "this",
  "it",
  "both",
  "old",
  "7",
  "...",
  "👢",
])("%s, in quotes", (text) => {
  expect(named(text)).toBe(`Is “${text}” gone?`);
});

test("a box or a pile can be called by where it was", () => {
  expect(["From beside the bed", "Under the sink", "Travel books"].map(saysWhere)).toEqual([
    true,
    true,
    false,
  ]);
  expect(fromWhere("From beside the bed")).toBe("from beside the bed");
  expect(fromWhere("Under the sink")).toBe("from under the sink");
  expect(fromWhere("From Mom")).toBe("from Mom");
  expect(fromWhere("From my mom")).toBe("from your mom");
});
