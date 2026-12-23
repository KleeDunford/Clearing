import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceMark, chosenLook, T, Tap, useGroupKeys } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { usePlates } from "./plates";

export interface PictureOption {
  value: string;
  label: string;
  detail?: string;
}

/**
 * Pick one, by its picture. With a line to read about each they stand under one another; when the
 * picture and the name are enough, side by side.
 */
export function PictureChoice({
  options,
  value,
  onChange,
  label,
  picture,
}: {
  options: readonly PictureOption[];
  value: string | null;
  onChange: (value: string) => void;
  /** Read out before the options. */
  label: string;
  picture: (value: string, size: number) => ReactNode;
}) {
  const { color } = useTheme();
  const plates = usePlates();
  const keys = useGroupKeys();
  const rows = options.some((o) => o.detail);
  return (
    <View
      ref={keys}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={rows ? styles.rows : styles.grid}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.detail ? `${o.label}. ${o.detail}` : o.label}
            style={[
              styles.option,
              rows ? styles.row : [styles.plate, { width: plates.wide }],
              chosenLook(color, on),
            ]}
          >
            {picture(o.value, !rows ? plates.wide - 2 * space.m : plates.narrow ? 44 : 80)}
            <View style={rows && styles.words}>
              <T as={rows ? "strong" : "label"} center={!rows}>
                {o.label}
              </T>
              {o.detail ? (
                <T as="small" tone="inkSoft">
                  {o.detail}
                </T>
              ) : null}
            </View>
            <View style={!rows && styles.corner}>
              <ChoiceMark kind="one" on={on} />
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: space.s + 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  option: { borderRadius: radius.field, borderWidth: 1.5 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    paddingLeft: space.s,
    paddingRight: space.l,
    paddingVertical: space.s,
  },
  plate: { alignItems: "center", gap: space.xs, paddingVertical: space.m },
  words: { flex: 1, gap: 2 },
  corner: { position: "absolute", top: space.s, right: space.s },
});
