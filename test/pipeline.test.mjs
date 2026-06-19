import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPipeline } from '../lib/index.mjs';

test('default pipeline keeps the expected pass order', () => {
  const pipeline = createPipeline();

  assert.deepEqual(
    pipeline.passes.map((pass) => pass.name),
    [
      'name-noise',
      'mangle-bindings',
      'string-encoding',
      'literal-poisoning',
      'opaque-predicates',
      'dead-branch-injection',
      'control-flow-flattening',
      'helper-indirection',
      'runtime-helpers'
    ]
  );
});

test('pipeline disables feature passes from config', () => {
  const pipeline = createPipeline({
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: { enabled: false },
    poisoning: { enabled: false }
  });

  assert.deepEqual(
    pipeline.passes.map((pass) => pass.name),
    ['runtime-helpers']
  );
});

test('pipeline can disable individual control-flow passes', () => {
  const pipeline = createPipeline({
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: {
      enabled: true,
      opaquePredicates: { enabled: false },
      flattening: { enabled: true }
    },
    poisoning: { enabled: false }
  });

  assert.deepEqual(
    pipeline.passes.map((pass) => pass.name),
    ['control-flow-flattening', 'runtime-helpers']
  );
});

test('pipeline can disable individual poisoning passes', () => {
  const pipeline = createPipeline({
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: { enabled: false },
    poisoning: {
      enabled: true,
      nameNoise: { enabled: false },
      literalMixing: { enabled: true },
      deadBranches: { enabled: false },
      helperIndirection: { enabled: true }
    }
  });

  assert.deepEqual(
    pipeline.passes.map((pass) => pass.name),
    ['literal-poisoning', 'helper-indirection', 'runtime-helpers']
  );
});
