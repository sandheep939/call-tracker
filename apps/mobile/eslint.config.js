const { fixupConfigRules } = require('@eslint/compat');
const reactNativeConfig = require('@react-native/eslint-config/flat');

module.exports = [
  {
    ignores: [
      'android/**',
      'ios/**',
      'node_modules/**',
      'dist/**',
      '.turbo/**',
    ],
  },
  // Some plugins in the React Native preset still call ESLint 8 context APIs.
  ...fixupConfigRules(reactNativeConfig),
];
