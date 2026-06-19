export function createNameGenerator({ prefix = '_0x', usedNames = new Set(), startIndex = 0, createName } = {}) {
  let index = startIndex;

  return {
    next() {
      while (true) {
        const name = createName ? createName(index) : `${prefix}${index.toString(36)}`;
        index += 1;

        if (!usedNames.has(name)) {
          usedNames.add(name);
          return name;
        }
      }
    }
  };
}

export function createUniqueProgramName(programPath, baseName) {
  return createUniqueScopeName(programPath.scope, baseName);
}

export function createUniqueScopeName(scope, baseName) {
  let suffix = 0;
  let candidate = baseName;

  while (scope.hasBinding(candidate) || scope.hasGlobal(candidate) || scope.hasReference(candidate)) {
    suffix += 1;
    candidate = `${baseName}_${suffix}`;
  }

  return candidate;
}
