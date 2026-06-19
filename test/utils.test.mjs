import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createNameGenerator } from '../lib/utils/name-generator.mjs';

test('name generator skips collisions and records generated names', () => {
  const usedNames = new Set(['_0x0', '_0x2']);
  const generator = createNameGenerator({ usedNames });

  assert.equal(generator.next(), '_0x1');
  assert.equal(generator.next(), '_0x3');
  assert.equal(usedNames.has('_0x1'), true);
  assert.equal(usedNames.has('_0x3'), true);
});
