module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    '^@carbon/react-native$': '<rootDir>/__mocks__/carbon-react-native.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|@react-navigation|@carbon)/)',
  ],
};
