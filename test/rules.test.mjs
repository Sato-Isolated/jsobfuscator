import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseJavaScript, traverse } from '../lib/core/ast.mjs';
import { canRenameBinding } from '../lib/rules/rename-safety.mjs';
import { createReservedNamesSet } from '../lib/rules/reserved-names.mjs';
import { shouldEncodeStringLiteral } from '../lib/rules/string-safety.mjs';
import {
  isFlattenableExpressionStatementPath,
  isFlattenableReturnStatementPath,
  isTopLevelFlatteningAllowed
} from '../lib/rules/control-flow-safety.mjs';

test('rename safety preserves imports, exports, and top-level bindings', () => {
  const ast = parseJavaScript(`
import readSource from "pkg";
export const publicValue = 1;
function wrapper(inputValue) {
  const localValue = inputValue + publicValue;
  return localValue;
}
`);
  const reservedNames = createReservedNamesSet();
  const decisions = {};

  traverse(ast, {
    Program(path) {
      decisions.importBinding = canRenameBinding(path.scope.getBinding('readSource'), {
        reservedNames,
        topLevel: false
      });
      decisions.exportBinding = canRenameBinding(path.scope.getBinding('publicValue'), {
        reservedNames,
        topLevel: false
      });
      decisions.topLevelFunction = canRenameBinding(path.scope.getBinding('wrapper'), {
        reservedNames,
        topLevel: false
      });
    },
    FunctionDeclaration(path) {
      if (path.node.id.name !== 'wrapper') {
        return;
      }

      decisions.parameter = canRenameBinding(path.scope.getBinding('inputValue'), {
        reservedNames,
        topLevel: false
      });
      decisions.local = canRenameBinding(path.scope.getBinding('localValue'), {
        reservedNames,
        topLevel: false
      });
    }
  });

  assert.equal(decisions.importBinding, false);
  assert.equal(decisions.exportBinding, false);
  assert.equal(decisions.topLevelFunction, false);
  assert.equal(decisions.parameter, true);
  assert.equal(decisions.local, true);
});

test('string safety preserves module specifiers and object keys', () => {
  const ast = parseJavaScript(`
import readSource from "pkg";
const loaded = require("node:fs");
const data = { "stableKey": "secret value" };
globalThis.result = "another secret";
readSource;
loaded;
data;
`);
  const decisions = new Map();

  traverse(ast, {
    StringLiteral(path) {
      decisions.set(path.node.value, shouldEncodeStringLiteral(path, { minLength: 4 }));
    }
  });

  assert.equal(decisions.get('pkg'), false);
  assert.equal(decisions.get('node:fs'), false);
  assert.equal(decisions.get('stableKey'), false);
  assert.equal(decisions.get('secret value'), true);
  assert.equal(decisions.get('another secret'), true);
});

test('control-flow safety accepts only linear safe statements', () => {
  const ast = parseJavaScript(`
globalThis.a = 1;
const blocked = 2;
while (blocked) {
  break;
}
function run() {
  globalThis.b = 2;
  return globalThis.b;
}
`);
  const decisions = {};

  traverse(ast, {
    Program(path) {
      decisions.topLevelAllowed = isTopLevelFlatteningAllowed(path);
      decisions.firstExpression = isFlattenableExpressionStatementPath(path.get('body.0'));
      decisions.declaration = isFlattenableExpressionStatementPath(path.get('body.1'));
      decisions.loop = isFlattenableExpressionStatementPath(path.get('body.2'));
    },
    ReturnStatement(path) {
      decisions.returnStatement = isFlattenableReturnStatementPath(path);
    }
  });

  assert.equal(decisions.topLevelAllowed, true);
  assert.equal(decisions.firstExpression, true);
  assert.equal(decisions.declaration, false);
  assert.equal(decisions.loop, false);
  assert.equal(decisions.returnStatement, true);
});

test('control-flow safety rejects module top-level flattening', () => {
  const ast = parseJavaScript('import value from "pkg"; globalThis.value = value;');
  let allowed = true;

  traverse(ast, {
    Program(path) {
      allowed = isTopLevelFlatteningAllowed(path);
    }
  });

  assert.equal(allowed, false);
});
