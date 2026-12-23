// A place where the clocks change, so tests about days and evenings mean something everywhere.
process.env.TZ = "America/New_York";

const shared = {
  // Reanimated runs in tests without its native half.
  resolver: "react-native-reanimated/jest/resolver.js",
  setupFilesAfterEnv: ["<rootDir>/src/testing/setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@clearing/(core|content)$": "<rootDir>/../../packages/$1/src/index.ts",
    "^@clearing/(core|content)/(.*)$": "<rootDir>/../../packages/$1/src/$2/index.ts",
    "^@react-native-async-storage/async-storage$":
      "@react-native-async-storage/async-storage/jest/async-storage-mock",
  },
};

/** @type {import('jest').Config} */
module.exports = {
  watchman: false,
  projects: [
    {
      ...shared,
      displayName: "phone",
      preset: "jest-expo",
      testMatch: ["<rootDir>/src/**/*.test.ts", "<rootDir>/src/**/*.test.tsx"],
      testPathIgnorePatterns: ["/node_modules/", "\\.web\\.test\\.tsx?$"],
    },
    {
      // Where focus goes, which only a document can show.
      ...shared,
      displayName: "browser",
      preset: "jest-expo/web",
      setupFiles: ["<rootDir>/src/testing/document.ts"],
      testMatch: ["<rootDir>/src/**/*.web.test.tsx"],
    },
  ],
};
