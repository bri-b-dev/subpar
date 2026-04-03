import 'react-native-gesture-handler/jestSetup'

// Global expo-sqlite mock — individual test files provide their own mockDb
// implementations via jest.mock('expo-sqlite', ...) for assertion control.
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}))
