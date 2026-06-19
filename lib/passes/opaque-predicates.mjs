import { t, traverse } from '../core/ast.mjs';
import { isOpaqueExpressionStatementPath, isOpaqueIfStatementPath } from '../rules/control-flow-safety.mjs';
import { createPrng, probabilityForIntensity } from '../utils/prng.mjs';
import { createUniqueProgramName } from '../utils/name-generator.mjs';
import { createOpaquePredicateRuntimeHelper } from './runtime-helpers.mjs';

export function createOpaquePredicatesPass() {
  return {
    name: 'opaque-predicates',
    run(ast, context) {
      const config = context.config.controlFlow;
      const prng = createPrng(config.seed + 17);
      const probability = probabilityForIntensity(config.intensity);
      let helperName = null;
      let changed = false;

      traverse(ast, {
        Program(path) {
          helperName = createUniqueProgramName(path, '__jso_predicate');
        },
        IfStatement(path) {
          if (!isOpaqueIfStatementPath(path) || !prng.chance(probability)) {
            return;
          }

          path.node.test = t.logicalExpression(
            '&&',
            createPredicateCall(helperName, context),
            path.node.test
          );
          changed = true;
          path.skip();
        },
        ExpressionStatement(path) {
          if (!isOpaqueExpressionStatementPath(path) || !prng.chance(probability)) {
            return;
          }

          path.replaceWith(t.ifStatement(
            createPredicateCall(helperName, context),
            t.blockStatement([t.expressionStatement(path.node.expression)]),
            t.blockStatement([t.expressionStatement(t.unaryExpression('void', t.numericLiteral(0)))])
          ));
          changed = true;
          path.skip();
        }
      });

      if (changed) {
        context.addRuntimeHelper(createOpaquePredicateRuntimeHelper({ helperName }));
      }
    }
  };
}

function createPredicateCall(helperName, context) {
  return t.callExpression(t.identifier(helperName), [
    t.numericLiteral(context.nextCounter('opaquePredicate'))
  ]);
}
