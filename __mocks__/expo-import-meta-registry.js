// Mock for expo/src/winter/ImportMetaRegistry to avoid jest-runtime "outside scope" errors
module.exports = {
  ImportMetaRegistry: {
    get url() {
      return null;
    },
  },
};
