export const defaultConfig = {
  inputDir: 'src',
  outputDir: 'dist',
  clean: true,
  compact: true,
  copyNonJavaScript: true,
  mangle: {
    enabled: true,
    topLevel: true,
    reservedNames: []
  },
  strings: {
    enabled: true,
    minLength: 4,
    encoding: 'base64'
  },
  controlFlow: {
    enabled: true,
    intensity: 'moderate',
    seed: 'dynamic',
    opaquePredicates: {
      enabled: true
    },
    flattening: {
      enabled: true,
      minStatements: 3
    }
  },
  poisoning: {
    enabled: true,
    intensity: 'moderate',
    seed: 'dynamic',
    deadBranches: {
      enabled: true
    },
    literalMixing: {
      enabled: true
    },
    helperIndirection: {
      enabled: true
    },
    nameNoise: {
      enabled: true
    }
  }
};
