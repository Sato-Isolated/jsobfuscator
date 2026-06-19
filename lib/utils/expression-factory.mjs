import { t } from '../core/ast.mjs';

export function createNumericPoisonExpression(value, prng) {
  if (!Number.isSafeInteger(value)) {
    return t.numericLiteral(value);
  }

  if (value < 0) {
    return t.unaryExpression('-', createNumericPoisonExpression(Math.abs(value), prng));
  }

  const mask = Math.floor(prng.next() * 128) + 1;
  const left = value ^ mask;

  return t.binaryExpression(
    '^',
    t.parenthesizedExpression(t.numericLiteral(left)),
    t.parenthesizedExpression(t.numericLiteral(mask))
  );
}

export function createBooleanPoisonExpression(value, prng) {
  const numberExpression = createNumericPoisonExpression(Math.floor(prng.next() * 128) + 1, prng);
  const zeroExpression = t.binaryExpression('^', t.cloneNode(numberExpression, true), t.cloneNode(numberExpression, true));

  if (value) {
    return t.binaryExpression('===', zeroExpression, t.numericLiteral(0));
  }

  return t.binaryExpression('!==', zeroExpression, t.numericLiteral(0));
}

export function createDeadExpression(prng) {
  const marker = Math.floor(prng.next() * 1024) + 1;

  return t.sequenceExpression([
    t.binaryExpression('+', t.numericLiteral(marker), t.numericLiteral(marker ^ 7)),
    t.unaryExpression('void', t.numericLiteral(0))
  ]);
}
