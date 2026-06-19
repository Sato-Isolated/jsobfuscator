import assert from 'node:assert/strict';
import vm from 'node:vm';
import { test } from 'node:test';
import { obfuscateJavaScript } from '../lib/index.mjs';

test('opaque predicates preserve runtime behavior', () => {
  const source = `
globalThis.total = 0;
globalThis.total += 2;
if (globalThis.total === 2) {
  globalThis.total += 3;
}
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: {
      enabled: true,
      intensity: 'high',
      seed: 1,
      opaquePredicates: { enabled: true },
      flattening: { enabled: false }
    },
    poisoning: { enabled: false }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.total, 5);
  assert.match(code, /__jso_predicate/);
});

test('control-flow flattening preserves a linear function with return', () => {
  const source = `
function run() {
  globalThis.trace = "";
  globalThis.trace += "a";
  globalThis.trace += "b";
  return globalThis.trace;
}
globalThis.result = run();
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: {
      enabled: true,
      intensity: 'high',
      seed: 2,
      opaquePredicates: { enabled: false },
      flattening: { enabled: true, minStatements: 3 }
    },
    poisoning: { enabled: false }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.result, 'ab');
  assert.match(code, /switch/);
  assert.match(code, /__jso_cf_/);
});

test('control-flow flattening preserves safe top-level scripts', () => {
  const source = `
globalThis.value = 1;
globalThis.value += 2;
globalThis.value *= 3;
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: {
      enabled: true,
      intensity: 'high',
      seed: 3,
      opaquePredicates: { enabled: false },
      flattening: { enabled: true, minStatements: 3 }
    },
    poisoning: { enabled: false }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.value, 9);
  assert.match(code, /switch/);
});

test('control-flow flattening skips declarations and complex control flow', () => {
  const source = `
function run() {
  const value = 1;
  while (globalThis.keepGoing) {
    break;
  }
  return value;
}
globalThis.result = run();
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: {
      enabled: true,
      intensity: 'high',
      seed: 4,
      opaquePredicates: { enabled: false },
      flattening: { enabled: true, minStatements: 3 }
    },
    poisoning: { enabled: false }
  });
  const sandbox = { globalThis: { keepGoing: true } };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.result, 1);
  assert.doesNotMatch(code, /switch/);
});
