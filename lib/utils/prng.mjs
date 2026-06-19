export function createPrng(seed = 0) {
  let state = seed >>> 0;

  return {
    next() {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    },
    chance(probability) {
      return this.next() < probability;
    }
  };
}

export function probabilityForIntensity(intensity) {
  if (intensity === 'low') {
    return 0.2;
  }

  if (intensity === 'high') {
    return 0.75;
  }

  return 0.4;
}
