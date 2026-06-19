export function createContext({ config, filename = '<inline>' }) {
  const counters = new Map();
  const runtimeHelpers = [];
  let nameNoiseEnabled = false;

  return {
    config,
    filename,
    enableNameNoise() {
      nameNoiseEnabled = true;
    },
    isNameNoiseEnabled() {
      return nameNoiseEnabled;
    },
    nextCounter(name) {
      const nextValue = counters.get(name) ?? 0;
      counters.set(name, nextValue + 1);
      return nextValue;
    },
    addRuntimeHelper(helper) {
      runtimeHelpers.push(helper);
    },
    getRuntimeHelpers() {
      return [...runtimeHelpers];
    }
  };
}
