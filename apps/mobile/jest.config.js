module.exports = {
  preset: '@react-native/jest-preset',
  // src/**/*.test.ts files are Vitest unit tests (run with `pnpm test:unit`).
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/src/'],
};
