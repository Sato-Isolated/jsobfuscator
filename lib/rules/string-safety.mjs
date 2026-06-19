export function shouldEncodeStringLiteral(path, { minLength }) {
  return !shouldSkipStringLiteral(path, minLength);
}

export function shouldSkipStringLiteral(path, minLength) {
  if (path.node.value.length < minLength) {
    return true;
  }

  const parentPath = path.parentPath;

  if (!parentPath) {
    return false;
  }

  if (parentPath.isDirective() || parentPath.isImportDeclaration() || parentPath.isExportAllDeclaration() || parentPath.isExportNamedDeclaration()) {
    return true;
  }

  if (parentPath.isExportSpecifier() || parentPath.isImportSpecifier()) {
    return true;
  }

  if ((parentPath.isObjectProperty() || parentPath.isObjectMethod() || parentPath.isClassMethod() || parentPath.isClassPrivateMethod()) && parentPath.node.key === path.node && !parentPath.node.computed) {
    return true;
  }

  if (parentPath.isMemberExpression() && parentPath.node.property === path.node && !parentPath.node.computed) {
    return true;
  }

  if (parentPath.isCallExpression() && parentPath.node.arguments[0] === path.node) {
    if (parentPath.get('callee').isImport()) {
      return true;
    }

    if (parentPath.get('callee').isIdentifier({ name: 'require' })) {
      return true;
    }
  }

  return false;
}
