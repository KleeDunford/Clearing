import { profileOf } from "@clearing/core";
import { useData } from "@/data";
import { MyToday } from "./my-today";
import { SupporterToday } from "./supporter-today";

/** The screen they see every day (`/`). */
export function TodayScreen() {
  const supporter = profileOf(useData()).audience === "supporter";
  return supporter ? <SupporterToday /> : <MyToday />;
}
