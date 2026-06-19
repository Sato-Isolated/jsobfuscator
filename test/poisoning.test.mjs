import assert from 'node:assert/strict';
import vm from 'node:vm';
import { test } from 'node:test';
import { obfuscateJavaScript } from '../lib/index.mjs';

test('literal poisoning preserves numeric and boolean runtime behavior', () => {
  const source = `
globalThis.value = 3 + 4;
globalThis.flag = true;
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: { enabled: false },
    poisoning: {
      enabled: true,
      intensity: 'high',
      seed: 10,
      literalMixing: { enabled: true },
      deadBranches: { enabled: false },
      helperIndirection: { enabled: false },
      nameNoise: { enabled: false }
    }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.value, 7);
  assert.equal(sandbox.globalThis.flag, true);
  assert.match(code, /\^/);
});

test('dead branch injection preserves runtime behavior and adds unreachable branches', () => {
  const source = `
globalThis.count = 0;
globalThis.count += 2;
globalThis.count += 3;
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: false },
    controlFlow: { enabled: false },
    poisoning: {
      enabled: true,
      intensity: 'high',
      seed: 11,
      literalMixing: { enabled: false },
      deadBranches: { enabled: true },
      helperIndirection: { enabled: false },
      nameNoise: { enabled: false }
    }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.count, 5);
  assert.match(code, /if/);
  assert.match(code, /void 0/);
});

test('helper indirection hides direct string helper calls', () => {
  const source = 'globalThis.result = "hidden text";';
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: true, minLength: 4, encoding: 'base64' },
    controlFlow: { enabled: false },
    poisoning: {
      enabled: true,
      intensity: 'high',
      seed: 12,
      literalMixing: { enabled: false },
      deadBranches: { enabled: false },
      helperIndirection: { enabled: true },
      nameNoise: { enabled: false }
    }
  });
  const sandbox = { Buffer, globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.result, 'hidden text');
  assert.match(code, /function\(_0x0\)\{return __jso_0\(_0x0\)\}/);
  assert.equal(code.includes('hidden text'), false);
});

test('name noise makes generated binding names less sequential', () => {
  const source = `
const alpha = 1;
const beta = alpha + 1;
globalThis.result = beta;
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: true, topLevel: true, reservedNames: [] },
    strings: { enabled: false },
    controlFlow: { enabled: false },
    poisoning: {
      enabled: true,
      intensity: 'high',
      seed: 13,
      literalMixing: { enabled: false },
      deadBranches: { enabled: false },
      helperIndirection: { enabled: false },
      nameNoise: { enabled: true }
    }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.result, 2);
  assert.equal(code.includes('_0x0'), false);
  assert.match(code, /_0x[a-z0-9]+_0/);
});
