import Svg, { Path } from "react-native-svg";
import { SHEET } from "./drawings";
import { pen } from "./ink";
import { mark, markSmall } from "./mark-shapes";
import { Sketch } from "./spot";

/** Clearing's mark. In ink and colour, or as one line in `color` if it is given. Decorative. */
export function Mark({ size = 96, color }: { size?: number; color?: string }) {
  const small = size < 48;
  const drawing = small ? markSmall : mark;
  if (!color) return <Sketch drawing={drawing} size={size} />;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${SHEET} ${SHEET}`}
      aria-hidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={pen(drawing.line + drawing.fine, small ? 4 : 2, 3)} fill={color} />
    </Svg>
  );
}
