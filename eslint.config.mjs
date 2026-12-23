import expo from "eslint-config-expo/flat.js";

export default [
  { ignores: ["**/node_modules", "**/dist", "**/.expo", "**/web-build", "supabase/functions/**"] },
  ...expo,
  {
    files: ["**/*.{ts,tsx}"],
    // tsc already checks that imports resolve, with the "@/" alias eslint does not know.
    rules: { "@typescript-eslint/no-explicit-any": "error", "import/no-unresolved": "off" },
  },
  {
    // The rules and the words stay pure: no React, no device, no clock, no chance.
    files: ["packages/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["react*", "expo*", "@/*"] }],
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: "Pass the time in." },
        { object: "Math", property: "random", message: "Use random/, seeded." },
      ],
    },
  },
  {
    files: ["apps/mobile/src/**/*.{ts,tsx}"],
    ignores: ["**/services/clock.ts", "**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: "Use now() from services/clock." },
      ],
    },
  },
];
