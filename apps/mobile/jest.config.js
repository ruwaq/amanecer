/** @type {import('jest').Config} */
module.exports = {
  projects: [
    // Unit tests for stores/services — node environment, no RN runtime
    {
      displayName: "unit",
      testMatch: [
        "<rootDir>/features/**/stores/__tests__/**/*.test.ts",
        "<rootDir>/features/**/services/__tests__/**/*.test.ts",
        "<rootDir>/shared/**/__tests__/**/*.test.ts",
      ],
      transform: {
        "\\.[jt]sx?$": [
          "babel-jest",
          {
            presets: [
              ["babel-preset-expo", { jsxRuntime: "automatic" }],
            ],
          },
        ],
      },
      transformIgnorePatterns: [
        "node_modules/(?!(expo|@expo|@amanecer|zustand|drizzle-orm)/)",
      ],
      setupFiles: ["./jest.setup.ts"],
      globals: {
        __DEV__: true,
      },
      moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
        "^react-native$": "<rootDir>/__mocks__/react-native.js",
        "^react-native-nitro-modules$":
          "<rootDir>/__mocks__/react-native-nitro-modules.js",
        "^react-native-mmkv$": "<rootDir>/__mocks__/react-native-mmkv.js",
        "^@amanecer/db/client$":
          "<rootDir>/__mocks__/@amanecer/db/client.js",
        "^@amanecer/db/schema$":
          "<rootDir>/__mocks__/@amanecer/db/schema.js",
        "^@amanecer/shared-utils$":
          "<rootDir>/../../packages/shared-utils/src/index.ts",
        "^@amanecer/shared-types$":
          "<rootDir>/../../packages/shared-types/src/index.ts",
      },
      testEnvironment: "node",
    },
    // Component tests — uses jest-expo for RN runtime
    {
      displayName: "components",
      preset: "jest-expo",
      testMatch: [
        "<rootDir>/features/**/components/__tests__/**/*.test.tsx",
      ],
      setupFiles: ["./jest.setup.ts"],
      transformIgnorePatterns: [
        "node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@amanecer/.*))",
      ],
      moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
        "^react-native-nitro-modules$":
          "<rootDir>/__mocks__/react-native-nitro-modules.js",
        "^react-native-mmkv$": "<rootDir>/__mocks__/react-native-mmkv.js",
        "^@amanecer/db/client$":
          "<rootDir>/__mocks__/@amanecer/db/client.js",
        "^@amanecer/db/schema$":
          "<rootDir>/__mocks__/@amanecer/db/schema.js",
      },
    },
  ],
  collectCoverageFrom: [
    "features/**/*.{ts,tsx}",
    "shared/**/*.{ts,tsx}",
    "!**/__tests__/**",
    "!**/node_modules/**",
  ],
};
