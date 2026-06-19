import { t, traverse } from '../core/ast.mjs';
import {
  isFlattenableExpressionStatementPath,
  isFlattenableReturnStatementPath,
  isTopLevelFlatteningAllowed
} from '../rules/control-flow-safety.mjs';
import { createUniqueScopeName } from '../utils/name-generator.mjs';
import { createPrng, probabilityForIntensity } from '../utils/prng.mjs';

export function createControlFlowFlatteningPass() {
  return {
    name: 'control-flow-flattening',
    run(ast, context) {
      const config = context.config.controlFlow;
      const prng = createPrng(config.seed + 101);
      const probability = probabilityForIntensity(config.intensity);

      traverse(ast, {
        BlockStatement: {
          exit(path) {
            flattenBodyPath(path, context, {
              allowFinalReturn: Boolean(path.getFunctionParent()),
              minStatements: config.flattening.minStatements,
              probability,
              prng
            });
          }
        },
        Program: {
          exit(path) {
            if (!isTopLevelFlatteningAllowed(path)) {
              return;
            }

            flattenBodyPath(path, context, {
              allowFinalReturn: false,
              minStatements: config.flattening.minStatements,
              probability,
              prng
            });
          }
        }
      });
    }
  };
}

function flattenBodyPath(bodyPath, context, options) {
  const bodyPaths = bodyPath.get('body');
  const newBody = [];
  let changed = false;
  let index = 0;

  while (index < bodyPaths.length) {
    const run = collectFlattenableRun(bodyPaths, index, options.allowFinalReturn);

    if (run.length >= options.minStatements && options.prng.chance(options.probability)) {
      newBody.push(...createFlattenedRun(run.map((path) => path.node), bodyPath, context));
      changed = true;
      index += run.length;
      continue;
    }

    newBody.push(bodyPaths[index].node);
    index += 1;
  }

  if (changed) {
    bodyPath.node.body = newBody;
  }
}

function collectFlattenableRun(bodyPaths, startIndex, allowFinalReturn) {
  const run = [];

  for (let index = startIndex; index < bodyPaths.length; index += 1) {
    const path = bodyPaths[index];

    if (isFlattenableExpressionStatementPath(path)) {
      run.push(path);
      continue;
    }

    if (allowFinalReturn && index === bodyPaths.length - 1 && run.length > 0 && isFlattenableReturnStatementPath(path)) {
      run.push(path);
    }

    break;
  }

  return run;
}

function createFlattenedRun(statements, bodyPath, context) {
  const stateName = createUniqueScopeName(
    bodyPath.scope,
    `__jso_cf_${context.nextCounter('controlFlowState')}`
  );
  const cases = statements.map((statement, index) => createSwitchCase(statement, index, statements.length, stateName));

  cases.push(t.switchCase(null, [
    createStateAssignment(stateName, -1),
    t.breakStatement()
  ]));

  return [
    t.variableDeclaration('let', [
      t.variableDeclarator(t.identifier(stateName), t.numericLiteral(0))
    ]),
    t.whileStatement(
      t.binaryExpression('!==', t.identifier(stateName), t.valueToNode(-1)),
      t.blockStatement([
        t.switchStatement(t.identifier(stateName), cases)
      ])
    )
  ];
}

function createSwitchCase(statement, index, totalStatements, stateName) {
  const consequent = [statement];

  if (!t.isReturnStatement(statement)) {
    const nextState = index === totalStatements - 1 ? -1 : index + 1;
    consequent.push(createStateAssignment(stateName, nextState), t.breakStatement());
  }

  return t.switchCase(t.numericLiteral(index), consequent);
}

function createStateAssignment(stateName, value) {
  return t.expressionStatement(t.assignmentExpression(
    '=',
    t.identifier(stateName),
    t.valueToNode(value)
  ));
}
