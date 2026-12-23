/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  watchman: false,
  // Reanimated runs in tests without its native half.
  resolver: "react-native-reanimated/jest/resolver.js",
  testMatch: ["<rootDir>/src/**/*.test.ts", "<rootDir>/src/**/*.test.tsx"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@clearing/(core|content)$": "<rootDir>/../../packages/$1/src/index.ts",
    "^@clearing/(core|content)/(.*)$": "<rootDir>/../../packages/$1/src/$2/index.ts",
    "^@react-native-async-storage/async-storage$":
      "@react-native-async-storage/async-storage/jest/async-storage-mock",
  },
};
