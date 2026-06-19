export function isLiteralPoisoningSafePath(path) {
  if (path.parentPath?.isObjectProperty({ key: path.node }) && !path.parentPath.node.computed) {
    return false;
  }

  if (path.parentPath?.isMemberExpression({ property: path.node }) && !path.parentPath.node.computed) {
    return false;
  }

  if (path.parentPath?.isImportDeclaration() || path.parentPath?.isExportDeclaration()) {
    return false;
  }

  if (path.findParent((parentPath) => parentPath.isImportDeclaration() || parentPath.isExportDeclaration())) {
    return false;
  }

  return true;
}

export function canInjectDeadBranchBefore(path) {
  if (!path.isExpressionStatement()) {
    return false;
  }

  if (path.node.directive) {
    return false;
  }

  return !path.findParent((parentPath) => parentPath.isImportDeclaration() || parentPath.isExportDeclaration());
}
