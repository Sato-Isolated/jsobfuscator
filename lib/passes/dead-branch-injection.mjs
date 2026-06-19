import { t, traverse } from '../core/ast.mjs';
import { canInjectDeadBranchBefore } from '../rules/poisoning-safety.mjs';
import { createBooleanPoisonExpression, createDeadExpression } from '../utils/expression-factory.mjs';
import { createPrng, probabilityForIntensity } from '../utils/prng.mjs';

export function createDeadBranchInjectionPass() {
  return {
    name: 'dead-branch-injection',
    run(ast, context) {
      const config = context.config.poisoning;
      const prng = createPrng(config.seed + 61);
      const probability = probabilityForIntensity(config.intensity);

      traverse(ast, {
        ExpressionStatement(path) {
          if (!canInjectDeadBranchBefore(path) || !prng.chance(probability)) {
            return;
          }

          path.insertBefore(t.ifStatement(
            createBooleanPoisonExpression(false, prng),
            t.blockStatement([
              t.expressionStatement(createDeadExpression(prng))
            ])
          ));
          path.skip();
        }
      });
    }
  };
}
