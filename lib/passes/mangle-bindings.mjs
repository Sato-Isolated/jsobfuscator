import { traverse } from '../core/ast.mjs';
import { canRenameBinding, collectUsedBindingNames } from '../rules/rename-safety.mjs';
import { createReservedNamesSet } from '../rules/reserved-names.mjs';
import { createNameGenerator } from '../utils/name-generator.mjs';
import { createPrng } from '../utils/prng.mjs';

export function createMangleBindingsPass() {
  return {
    name: 'mangle-bindings',
    run(ast, context) {
      const config = context.config.mangle;
      const reservedNames = createReservedNamesSet(config.reservedNames);
      const usedNames = collectUsedBindingNames(ast, reservedNames);
      const nameGenerator = createNameGenerator({
        usedNames,
        createName: context.isNameNoiseEnabled()
          ? createNoisyNameFactory(context.config.poisoning.seed)
          : undefined
      });
      const renamedBindings = new WeakSet();

      traverse(ast, {
        Scopable(path) {
          if (path.isProgram() && config.topLevel !== true) {
            return;
          }

          for (const binding of Object.values(path.scope.bindings)) {
            if (renamedBindings.has(binding) || !canRenameBinding(binding, {
              reservedNames,
              topLevel: config.topLevel
            })) {
              continue;
            }

            const oldName = binding.identifier.name;
            const newName = nameGenerator.next();

            path.scope.rename(oldName, newName);
            renamedBindings.add(binding);
          }
        }
      });
    }
  };
}

function createNoisyNameFactory(seed) {
  const prng = createPrng(seed + 701);

  return (index) => {
    const salt = Math.floor(prng.next() * 0xffff).toString(36);
    return `_0x${salt}_${index.toString(36)}`;
  };
}
