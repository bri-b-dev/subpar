module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['./jest.setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|react-navigation|@react-navigation/.*|victory-native|react-native-svg|react-native-reanimated|react-native-worklets|@shopify/react-native-skia))',
  ],
  testMatch: ['**/src/**/*.test.ts', '**/src/**/*.test.tsx'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^assets/(.*)$': '<rootDir>/assets/$1',
    '^expo/src/winter/ImportMetaRegistry$': '<rootDir>/__mocks__/expo-import-meta-registry.js',
    '^expo/src/winter$': '<rootDir>/__mocks__/expo-winter.js',
    '^expo/src/winter/runtime$': '<rootDir>/__mocks__/expo-winter.js',
  },
}
