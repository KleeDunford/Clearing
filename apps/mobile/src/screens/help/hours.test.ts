import { whenItOpens } from "./hours";

const at = (day: number, hour: number, minutes = 0) =>
  new Date(2027, 0, day, hour, minutes).getTime();
const TEN = { days: [1, 2, 3, 4, 5], from: 10, to: 22 };

it("says the day and the hour by the clock of whoever reads it", () => {
  // January 8, 2027 is a Friday. After midnight, "today" would be two days at once.
  expect(whenItOpens(at(8, 10), TEN)).toBe("Friday at 10 am");
  expect(whenItOpens(at(11, 10), TEN)).toBe("Monday at 10 am");
  // Far from New York, whose hours stand beside it.
  expect(whenItOpens(at(11, 19, 30), TEN)).toBe("Monday at 7:30 pm, your time");
});
