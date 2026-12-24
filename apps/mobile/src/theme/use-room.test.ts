import { renderHook } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { useDrawing } from "./index";

const before = Dimensions.get("window");
afterEach(() => Dimensions.set({ window: before }));

const on = async (width: number, height: number, fontScale = 1) => {
  Dimensions.set({ window: { width, height, scale: 2, fontScale } });
  return (await renderHook(useDrawing)).result.current;
};

it("makes drawings smaller for large words and small phones, and never takes one away", async () => {
  expect(await on(390, 844)).toEqual({ page: 190, spot: 112, card: 72, row: 56 });
  const small = { page: 120, spot: 88, card: 56, row: 44 };
  expect(await on(390, 844, 1.4)).toEqual(small);
  expect(await on(320, 568)).toEqual(small);
  expect(await on(320, 568, 3)).toEqual(small);
});

it("makes them half as large again on a wide page, and leaves a low one its words", async () => {
  expect(await on(820, 1180)).toEqual({ page: 285, spot: 168, card: 108, row: 84 });
  expect(await on(1280, 800)).toMatchObject({ page: 224, spot: 116 });
});
