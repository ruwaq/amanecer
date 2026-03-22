// Mock for react-native-mmkv
const store = new Map();

const createMMKV = () => ({
  getString: (key) => {
    const v = store.get(key);
    return typeof v === "string" ? v : undefined;
  },
  set: (key, value) => {
    store.set(key, value);
  },
  getBoolean: (key) => {
    const v = store.get(key);
    return typeof v === "boolean" ? v : undefined;
  },
  getNumber: (key) => {
    const v = store.get(key);
    return typeof v === "number" ? v : undefined;
  },
  remove: (key) => {
    store.delete(key);
  },
  delete: (key) => {
    store.delete(key);
  },
  contains: (key) => store.has(key),
  getAllKeys: () => [...store.keys()],
  clearAll: () => store.clear(),
});

module.exports = {
  createMMKV,
  MMKV: createMMKV,
};
