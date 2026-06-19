import assert from 'node:assert/strict';
import vm from 'node:vm';
import { test } from 'node:test';
import { obfuscateJavaScript } from '../lib/index.mjs';

test('renames local bindings without changing runtime behavior', () => {
  const source = `
function run(input) {
  const secretValue = "visible";
  const localNumber = input + 2;
  return secretValue + ":" + localNumber;
}
globalThis.__result = run(3);
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: true, topLevel: false, reservedNames: [] },
    strings: { enabled: false }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.__result, 'visible:5');
  assert.equal(code.includes('secretValue'), false);
  assert.equal(code.includes('localNumber'), false);
});

test('renames safe top-level bindings when enabled', () => {
  const source = `
const topLevelSecret = 2;
function publicLookingName(value) {
  return value + topLevelSecret;
}
globalThis.__result = publicLookingName(3);
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: true, topLevel: true, reservedNames: [] },
    strings: { enabled: false },
    controlFlow: { enabled: false }
  });
  const sandbox = { globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.__result, 5);
  assert.equal(code.includes('topLevelSecret'), false);
  assert.equal(code.includes('publicLookingName'), false);
});

test('top-level rename preserves exported module bindings', () => {
  const source = `
export const publicName = 1;
const privateName = publicName + 1;
export function readValue() {
  return privateName;
}
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: true, topLevel: true, reservedNames: [] },
    strings: { enabled: false },
    controlFlow: { enabled: false }
  });

  assert.match(code, /publicName/);
  assert.match(code, /readValue/);
  assert.equal(code.includes('privateName'), false);
});

test('encodes long string literals without eval', () => {
  const source = 'globalThis.__value = "super secret token";';
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: false },
    strings: { enabled: true, minLength: 4, encoding: 'base64' }
  });
  const sandbox = { Buffer, globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.__value, 'super secret token');
  assert.equal(code.includes('super secret token'), false);
  assert.equal(code.includes('eval'), false);
});

test('encodes template chunks and static member properties', () => {
  const source = `
const greeting = "bonjour";
function run(name) {
  return \`${'${greeting} Le ${name} fonctionne.'}\`;
}
console.log(run("test"));
globalThis.__result = run("target");
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: true, topLevel: true, reservedNames: [] },
    strings: { enabled: true, minLength: 4, encoding: 'base64' },
    controlFlow: { enabled: false }
  });
  const sandbox = { Buffer, console: { log() {} }, globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.__result, 'bonjour Le target fonctionne.');
  assert.equal(code.includes(' Le '), false);
  assert.equal(code.includes('fonctionne'), false);
  assert.equal(code.includes('.log'), false);
  assert.equal(code.includes('__result'), false);
});

test('encodes literals inside template expressions', () => {
  const source = `
const values = new Map([["secret-key", "secret-value"]]);
globalThis.__result = \`value: ${'${values.get("secret-key")}' }\`;
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: true, topLevel: true, reservedNames: [] },
    strings: { enabled: true, minLength: 4, encoding: 'base64' },
    controlFlow: { enabled: false },
    poisoning: { enabled: false }
  });
  const sandbox = { Buffer, Map, globalThis: {} };

  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.globalThis.__result, 'value: secret-value');
  assert.equal(code.includes('secret-key'), false);
  assert.equal(code.includes('secret-value'), false);
  assert.equal(code.includes('.get'), false);
});

test('preserves module specifiers, exports, and object property keys', () => {
  const source = `
import { readFile as readSource } from "node:fs/promises";
export const publicName = "visible export string";
const config = { stableKey: publicName };
export function getStableKey() {
  return config.stableKey;
}
readSource;
`;
  const { code } = obfuscateJavaScript(source, {
    compact: true,
    mangle: { enabled: true, topLevel: false, reservedNames: [] },
    strings: { enabled: true, minLength: 4, encoding: 'base64' }
  });

  assert.match(code, /node:fs\/promises/);
  assert.match(code, /publicName/);
  assert.match(code, /stableKey/);
});
