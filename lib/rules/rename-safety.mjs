import { traverse, t } from '../core/ast.mjs';
import { isInternalName } from './reserved-names.mjs';

export function collectUsedBindingNames(ast, seedNames = new Set()) {
  const names = new Set(seedNames);

  traverse(ast, {
    Scopable(path) {
      for (const bindingName of Object.keys(path.scope.bindings)) {
        names.add(bindingName);
      }

      for (const globalName of Object.keys(path.scope.globals)) {
        names.add(globalName);
      }
    }
  });

  return names;
}

export function canRenameBinding(binding, { reservedNames, topLevel }) {
  const name = binding.identifier.name;

  if (reservedNames.has(name) || isInternalName(name)) {
    return false;
  }

  if (!t.isIdentifier(binding.identifier)) {
    return false;
  }

  if (binding.kind === 'module' || binding.path.isImportSpecifier() || binding.path.isImportDefaultSpecifier() || binding.path.isImportNamespaceSpecifier()) {
    return false;
  }

  if (binding.path.findParent((parentPath) => parentPath.isExportDeclaration())) {
    return false;
  }

  if (binding.scope.path.isProgram() && topLevel !== true) {
    return false;
  }

  return true;
}
