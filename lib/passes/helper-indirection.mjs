import { t, traverse } from '../core/ast.mjs';
import { createUniqueProgramName } from '../utils/name-generator.mjs';
import { createHelperIndirectionRuntimeHelper } from './runtime-helpers.mjs';

export function createHelperIndirectionPass() {
  return {
    name: 'helper-indirection',
    run(ast, context) {
      const replacements = [];
      let proxyName = null;

      traverse(ast, {
        Program(path) {
          proxyName = createUniqueProgramName(path, `__jso_${context.nextCounter('helperProxy').toString(36)}x`);
        },
        CallExpression(path) {
          if (!isStringHelperCall(path)) {
            return;
          }

          replacements.push(path.node.callee.name);
          path.node.callee = t.identifier(proxyName);
        }
      });

      if (replacements.length > 0) {
        context.addRuntimeHelper(createHelperIndirectionRuntimeHelper({
          proxyName,
          targetName: replacements[0]
        }));
      }
    }
  };
}

function isStringHelperCall(path) {
  return t.isIdentifier(path.node.callee) && /^__jso_\w+$/.test(path.node.callee.name);
}
