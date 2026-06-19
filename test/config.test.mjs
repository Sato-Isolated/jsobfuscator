import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { defaultConfig } from '../lib/config/defaults.mjs';
import { normalizeConfig } from '../lib/config/schema.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('normalizes partial config with defaults', () => {
  const config = normalizeConfig({
    mangle: {
      reservedNames: ['keepName']
    }
  });

  assert.equal(config.inputDir, 'src');
  assert.equal(config.outputDir, 'dist');
  assert.equal(config.mangle.enabled, true);
  assert.equal(config.mangle.topLevel, true);
  assert.deepEqual(config.mangle.reservedNames, ['keepName']);
  assert.equal(config.strings.encoding, 'base64');
  assert.equal(config.controlFlow.enabled, true);
  assert.equal(config.controlFlow.intensity, 'moderate');
  assert.equal(Number.isInteger(config.controlFlow.seed), true);
  assert.equal(config.controlFlow.opaquePredicates.enabled, true);
  assert.equal(config.controlFlow.flattening.minStatements, 3);
  assert.equal(config.poisoning.enabled, true);
  assert.equal(config.poisoning.intensity, 'moderate');
  assert.equal(Number.isInteger(config.poisoning.seed), true);
  assert.equal(config.poisoning.deadBranches.enabled, true);
  assert.equal(config.poisoning.literalMixing.enabled, true);
  assert.equal(config.poisoning.helperIndirection.enabled, true);
  assert.equal(config.poisoning.nameNoise.enabled, true);
});

test('rejects unknown config keys', () => {
  assert.throws(
    () => normalizeConfig({ extra: true }),
    /unknown key "config\.extra"/
  );

  assert.throws(
    () => normalizeConfig({ strings: { mode: 'base64' } }),
    /unknown key "config\.strings\.mode"/
  );

  assert.throws(
    () => normalizeConfig({ controlFlow: { flattening: { threshold: 3 } } }),
    /unknown key "config\.controlFlow\.flattening\.threshold"/
  );

  assert.throws(
    () => normalizeConfig({ poisoning: { literalMixing: { amount: 3 } } }),
    /unknown key "config\.poisoning\.literalMixing\.amount"/
  );
});

test('rejects invalid config types and values', () => {
  assert.throws(
    () => normalizeConfig({ clean: 'yes' }),
    /config\.clean must be a boolean/
  );

  assert.throws(
    () => normalizeConfig({ inputDir: '../src' }),
    /config\.inputDir must be a relative path inside the project/
  );

  assert.throws(
    () => normalizeConfig({ strings: { encoding: 'rot13' } }),
    /config\.strings\.encoding must be one of: base64/
  );

  assert.throws(
    () => normalizeConfig({ controlFlow: { intensity: 'maximum' } }),
    /config\.controlFlow\.intensity must be one of: low, moderate, high/
  );

  assert.throws(
    () => normalizeConfig({ controlFlow: { flattening: { minStatements: 0 } } }),
    /config\.controlFlow\.flattening\.minStatements must be a positive integer/
  );

  assert.throws(
    () => normalizeConfig({ poisoning: { intensity: 'toxic' } }),
    /config\.poisoning\.intensity must be one of: low, moderate, high/
  );

  assert.throws(
    () => normalizeConfig({ poisoning: { helperIndirection: { enabled: 'yes' } } }),
    /config\.poisoning\.helperIndirection\.enabled must be a boolean/
  );

  assert.throws(
    () => normalizeConfig({ controlFlow: { seed: 'random' } }),
    /config\.controlFlow\.seed must be a non-negative integer or "dynamic"/
  );
});

test('root config is complete and accepted by strict schema', async () => {
  const rootConfig = JSON.parse(await readFile(path.join(projectRoot, 'obfuscator.config.json'), 'utf8'));
  const normalized = normalizeConfig(rootConfig);

  assert.equal(rootConfig.controlFlow.seed, 'dynamic');
  assert.equal(rootConfig.poisoning.seed, 'dynamic');
  assert.deepEqual(Object.keys(rootConfig).sort(), Object.keys(defaultConfig).sort());
  assert.deepEqual(Object.keys(rootConfig.mangle).sort(), Object.keys(defaultConfig.mangle).sort());
  assert.deepEqual(Object.keys(rootConfig.strings).sort(), Object.keys(defaultConfig.strings).sort());
  assert.deepEqual(Object.keys(rootConfig.controlFlow).sort(), Object.keys(defaultConfig.controlFlow).sort());
  assert.deepEqual(Object.keys(rootConfig.poisoning).sort(), Object.keys(defaultConfig.poisoning).sort());
  assert.equal(normalized.poisoning.deadBranches.enabled, true);
  assert.equal(Number.isInteger(normalized.controlFlow.seed), true);
  assert.equal(Number.isInteger(normalized.poisoning.seed), true);
});

test('numeric seeds stay reproducible when explicitly configured', () => {
  const config = normalizeConfig({
    controlFlow: { seed: 1337 },
    poisoning: { seed: 4242 }
  });

  assert.equal(config.controlFlow.seed, 1337);
  assert.equal(config.poisoning.seed, 4242);
});
