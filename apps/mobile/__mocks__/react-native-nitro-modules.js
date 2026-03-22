// Mock for react-native-nitro-modules (native module not available in test env)
module.exports = {
  NitroModules: {
    createHybridObject: jest.fn(),
  },
};
