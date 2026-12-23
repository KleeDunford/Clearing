import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/theme";
import { farTrees, MARK_SIZE, nearTrees, onPage, onWood, sunlight } from "./mark-shapes";

/** Clearing's mark. In full colour, or in one colour if `color` is given. Decorative. */
export function Mark({ size = 96, color }: { size?: number; color?: string }) {
  const { isDark } = useTheme();
  const look = isDark ? onWood : onPage;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${MARK_SIZE} ${MARK_SIZE}`}
      aria-hidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={farTrees} fill={color ?? look.far} />
      <Path d={nearTrees} fill={color ?? look.near} />
      <Path d={sunlight} fill={color ?? look.sun} />
    </Svg>
  );
}
