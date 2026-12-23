// A place where the clocks change, as in the app's tests. `TZ=Pacific/Auckland npx jest` tries another.
process.env.TZ ??= "America/New_York";

/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/**/*.test.ts"],
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        tsconfig: {
          module: "commonjs",
          moduleResolution: "bundler",
          target: "es2022",
          esModuleInterop: true,
          isolatedModules: true,
          ignoreDeprecations: "6.0",
        },
      },
    ],
  },
  moduleNameMapper: {
    "^@clearing/core$": "<rootDir>/../core/src/index.ts",
    "^@clearing/core/(.*)$": "<rootDir>/../core/src/$1/index.ts",
    "^@clearing/content$": "<rootDir>/../content/src/index.ts",
    "^@clearing/content/(.*)$": "<rootDir>/../content/src/$1/index.ts",
  },
};
