import { randomInt } from 'node:crypto';
import path from 'node:path';
import { defaultConfig } from './defaults.mjs';

const topLevelKeys = new Set([
  'inputDir',
  'outputDir',
  'clean',
  'compact',
  'copyNonJavaScript',
  'mangle',
  'strings',
  'controlFlow',
  'poisoning'
]);
const mangleKeys = new Set(['enabled', 'topLevel', 'reservedNames']);
const stringKeys = new Set(['enabled', 'minLength', 'encoding']);
const controlFlowKeys = new Set(['enabled', 'intensity', 'seed', 'opaquePredicates', 'flattening']);
const opaquePredicateKeys = new Set(['enabled']);
const flatteningKeys = new Set(['enabled', 'minStatements']);
const poisoningKeys = new Set(['enabled', 'intensity', 'seed', 'deadBranches', 'literalMixing', 'helperIndirection', 'nameNoise']);
const poisoningFeatureKeys = new Set(['enabled']);

export function normalizeConfig(rawConfig = {}) {
  assertPlainObject(rawConfig, 'config');
  assertKnownKeys(rawConfig, topLevelKeys, 'config');

  if (rawConfig.mangle !== undefined) {
    assertPlainObject(rawConfig.mangle, 'config.mangle');
    assertKnownKeys(rawConfig.mangle, mangleKeys, 'config.mangle');
  }

  if (rawConfig.strings !== undefined) {
    assertPlainObject(rawConfig.strings, 'config.strings');
    assertKnownKeys(rawConfig.strings, stringKeys, 'config.strings');
  }

  if (rawConfig.controlFlow !== undefined) {
    assertPlainObject(rawConfig.controlFlow, 'config.controlFlow');
    assertKnownKeys(rawConfig.controlFlow, controlFlowKeys, 'config.controlFlow');

    if (rawConfig.controlFlow.opaquePredicates !== undefined) {
      assertPlainObject(rawConfig.controlFlow.opaquePredicates, 'config.controlFlow.opaquePredicates');
      assertKnownKeys(rawConfig.controlFlow.opaquePredicates, opaquePredicateKeys, 'config.controlFlow.opaquePredicates');
    }

    if (rawConfig.controlFlow.flattening !== undefined) {
      assertPlainObject(rawConfig.controlFlow.flattening, 'config.controlFlow.flattening');
      assertKnownKeys(rawConfig.controlFlow.flattening, flatteningKeys, 'config.controlFlow.flattening');
    }
  }

  if (rawConfig.poisoning !== undefined) {
    assertPlainObject(rawConfig.poisoning, 'config.poisoning');
    assertKnownKeys(rawConfig.poisoning, poisoningKeys, 'config.poisoning');

    for (const featureName of ['deadBranches', 'literalMixing', 'helperIndirection', 'nameNoise']) {
      if (rawConfig.poisoning[featureName] !== undefined) {
        assertPlainObject(rawConfig.poisoning[featureName], `config.poisoning.${featureName}`);
        assertKnownKeys(rawConfig.poisoning[featureName], poisoningFeatureKeys, `config.poisoning.${featureName}`);
      }
    }
  }

  const config = {
    ...defaultConfig,
    ...rawConfig,
    mangle: {
      ...defaultConfig.mangle,
      ...(rawConfig.mangle ?? {})
    },
    strings: {
      ...defaultConfig.strings,
      ...(rawConfig.strings ?? {})
    },
    controlFlow: {
      ...defaultConfig.controlFlow,
      ...(rawConfig.controlFlow ?? {}),
      opaquePredicates: {
        ...defaultConfig.controlFlow.opaquePredicates,
        ...(rawConfig.controlFlow?.opaquePredicates ?? {})
      },
      flattening: {
        ...defaultConfig.controlFlow.flattening,
        ...(rawConfig.controlFlow?.flattening ?? {})
      }
    },
    poisoning: {
      ...defaultConfig.poisoning,
      ...(rawConfig.poisoning ?? {}),
      deadBranches: {
        ...defaultConfig.poisoning.deadBranches,
        ...(rawConfig.poisoning?.deadBranches ?? {})
      },
      literalMixing: {
        ...defaultConfig.poisoning.literalMixing,
        ...(rawConfig.poisoning?.literalMixing ?? {})
      },
      helperIndirection: {
        ...defaultConfig.poisoning.helperIndirection,
        ...(rawConfig.poisoning?.helperIndirection ?? {})
      },
      nameNoise: {
        ...defaultConfig.poisoning.nameNoise,
        ...(rawConfig.poisoning?.nameNoise ?? {})
      }
    }
  };

  assertRelativePath(config.inputDir, 'config.inputDir');
  assertRelativePath(config.outputDir, 'config.outputDir');
  assertBoolean(config.clean, 'config.clean');
  assertBoolean(config.compact, 'config.compact');
  assertBoolean(config.copyNonJavaScript, 'config.copyNonJavaScript');
  assertBoolean(config.mangle.enabled, 'config.mangle.enabled');
  assertBoolean(config.mangle.topLevel, 'config.mangle.topLevel');
  assertStringArray(config.mangle.reservedNames, 'config.mangle.reservedNames');
  assertBoolean(config.strings.enabled, 'config.strings.enabled');
  assertNonNegativeInteger(config.strings.minLength, 'config.strings.minLength');
  assertOneOf(config.strings.encoding, ['base64'], 'config.strings.encoding');
  assertBoolean(config.controlFlow.enabled, 'config.controlFlow.enabled');
  assertOneOf(config.controlFlow.intensity, ['low', 'moderate', 'high'], 'config.controlFlow.intensity');
  config.controlFlow.seed = normalizeSeed(config.controlFlow.seed, 'config.controlFlow.seed');
  assertBoolean(config.controlFlow.opaquePredicates.enabled, 'config.controlFlow.opaquePredicates.enabled');
  assertBoolean(config.controlFlow.flattening.enabled, 'config.controlFlow.flattening.enabled');
  assertPositiveInteger(config.controlFlow.flattening.minStatements, 'config.controlFlow.flattening.minStatements');
  assertBoolean(config.poisoning.enabled, 'config.poisoning.enabled');
  assertOneOf(config.poisoning.intensity, ['low', 'moderate', 'high'], 'config.poisoning.intensity');
  config.poisoning.seed = normalizeSeed(config.poisoning.seed, 'config.poisoning.seed');
  assertBoolean(config.poisoning.deadBranches.enabled, 'config.poisoning.deadBranches.enabled');
  assertBoolean(config.poisoning.literalMixing.enabled, 'config.poisoning.literalMixing.enabled');
  assertBoolean(config.poisoning.helperIndirection.enabled, 'config.poisoning.helperIndirection.enabled');
  assertBoolean(config.poisoning.nameNoise.enabled, 'config.poisoning.nameNoise.enabled');

  return config;
}

function assertPlainObject(value, field) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid config: ${field} must be an object.`);
  }
}

function assertKnownKeys(value, knownKeys, field) {
  for (const key of Object.keys(value)) {
    if (!knownKeys.has(key)) {
      throw new Error(`Invalid config: unknown key "${field}.${key}".`);
    }
  }
}

function assertBoolean(value, field) {
  if (typeof value !== 'boolean') {
    throw new Error(`Invalid config: ${field} must be a boolean.`);
  }
}

function assertStringArray(value, field) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`Invalid config: ${field} must be an array of strings.`);
  }
}

function assertNonNegativeInteger(value, field) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`Invalid config: ${field} must be a non-negative integer.`);
  }
}

function assertPositiveInteger(value, field) {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`Invalid config: ${field} must be a positive integer.`);
  }
}

function normalizeSeed(value, field) {
  if (value === 'dynamic') {
    return randomInt(0, 0x100000000);
  }

  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`Invalid config: ${field} must be a non-negative integer or "dynamic".`);
  }

  return value;
}

function assertOneOf(value, acceptedValues, field) {
  if (!acceptedValues.includes(value)) {
    throw new Error(`Invalid config: ${field} must be one of: ${acceptedValues.join(', ')}.`);
  }
}

function assertRelativePath(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Invalid config: ${field} must be a non-empty relative path.`);
  }

  if (path.isAbsolute(value) || value.split(/[\\/]+/).includes('..')) {
    throw new Error(`Invalid config: ${field} must be a relative path inside the project.`);
  }
}
