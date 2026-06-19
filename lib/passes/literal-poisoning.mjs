import { traverse } from '../core/ast.mjs';
import { isLiteralPoisoningSafePath } from '../rules/poisoning-safety.mjs';
import { createBooleanPoisonExpression, createNumericPoisonExpression } from '../utils/expression-factory.mjs';
import { createPrng, probabilityForIntensity } from '../utils/prng.mjs';

export function createLiteralPoisoningPass() {
  return {
    name: 'literal-poisoning',
    run(ast, context) {
      const config = context.config.poisoning;
      const prng = createPrng(config.seed + 31);
      const probability = probabilityForIntensity(config.intensity);

      traverse(ast, {
        BooleanLiteral(path) {
          if (!isLiteralPoisoningSafePath(path) || !prng.chance(probability)) {
            return;
          }

          path.replaceWith(createBooleanPoisonExpression(path.node.value, prng));
          path.skip();
        },
        NumericLiteral(path) {
          if (!isLiteralPoisoningSafePath(path) || !Number.isSafeInteger(path.node.value) || !prng.chance(probability)) {
            return;
          }

          path.replaceWith(createNumericPoisonExpression(path.node.value, prng));
          path.skip();
        }
      });
    }
  };
}
