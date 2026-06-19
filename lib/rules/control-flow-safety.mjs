export function isTopLevelFlatteningAllowed(programPath) {
  return !programPath.node.body.some((statement) => statement.type.startsWith('Import') || statement.type.startsWith('Export'));
}

export function isOpaqueExpressionStatementPath(path) {
  return path.isExpressionStatement() && !path.node.directive && !containsUnsafeControlFlow(path);
}

export function isOpaqueIfStatementPath(path) {
  return path.isIfStatement() && isSafeExpressionPath(path.get('test'));
}

export function isFlattenableExpressionStatementPath(path) {
  return path.isExpressionStatement() && !path.node.directive && !containsUnsafeControlFlow(path);
}

export function isFlattenableReturnStatementPath(path) {
  if (!path.isReturnStatement()) {
    return false;
  }

  const argumentPath = path.get('argument');

  if (!argumentPath.node) {
    return true;
  }

  return isSafeExpressionPath(argumentPath);
}

export function isSafeExpressionPath(path) {
  if (!path.node) {
    return true;
  }

  return !containsUnsafeControlFlow(path);
}

export function containsUnsafeControlFlow(path) {
  let unsafe = false;

  path.traverse({
    AwaitExpression(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    BreakStatement(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    Class(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    ContinueStatement(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    ExportDeclaration(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    Function(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    ImportDeclaration(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    LabeledStatement(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    Super(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    SwitchStatement(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    ThrowStatement(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    TryStatement(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    VariableDeclaration(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    },
    YieldExpression(unsafePath) {
      unsafe = true;
      unsafePath.stop();
    }
  });

  return unsafe;
}
