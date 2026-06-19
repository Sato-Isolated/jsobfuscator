import { parseJavaScriptFragment, traverse } from '../core/ast.mjs';

export function createRuntimeHelpersPass() {
  return {
    name: 'runtime-helpers',
    run(ast, context) {
      const helpers = context.getRuntimeHelpers();

      if (helpers.length === 0) {
        return;
      }

      const helperNodes = helpers.flatMap((helper) => helper.toNodes());

      traverse(ast, {
        Program(path) {
          const insertAt = firstNonImportIndex(path.node.body);
          path.node.body.splice(insertAt, 0, ...helperNodes);
          path.stop();
        }
      });
    }
  };
}

export function createStringDecoderRuntimeHelper({ helperName, encodedStrings }) {
  const arrayName = `${helperName}_0`;
  const decoderName = `${helperName}_1`;

  return {
    kind: 'string-decoder',
    toNodes() {
      return parseJavaScriptFragment(`
const ${arrayName} = ${JSON.stringify(encodedStrings)};
const ${decoderName} = function (_0x0) {
  const _0x5 = String['fromCharCode'](98, 97, 115, 101, 54, 52);
  const _0x6 = String['fromCharCode'](98, 105, 110, 97, 114, 121);
  const _0x1 = typeof atob === 'function'
    ? atob(_0x0)
    : Buffer['from'](_0x0, _0x5)['toString'](_0x6);
  let _0x2 = '';

  for (let _0x3 = 0; _0x3 < _0x1.length; _0x3 += 1) {
    _0x2 += '%' + _0x1.charCodeAt(_0x3).toString(16).padStart(2, '0');
  }

  return decodeURIComponent(_0x2);
};
const ${helperName} = function (_0x4) {
  return ${decoderName}(${arrayName}[_0x4]);
};
`);
    }
  };
}

export function createOpaquePredicateRuntimeHelper({ helperName }) {
  return {
    kind: 'opaque-predicate',
    toNodes() {
      return parseJavaScriptFragment(`
const ${helperName} = function (value) {
  const _0x0 = (value * 1103515245 + 12345) | 0;
  return (_0x0 ^ _0x0) === 0;
};
`);
    }
  };
}

export function createHelperIndirectionRuntimeHelper({ proxyName, targetName }) {
  return {
    kind: 'helper-indirection',
    toNodes() {
      return parseJavaScriptFragment(`
const ${proxyName} = function (_0x0) {
  return ${targetName}(_0x0);
};
`);
    }
  };
}

function firstNonImportIndex(body) {
  let index = 0;

  while (index < body.length && body[index].type === 'ImportDeclaration') {
    index += 1;
  }

  return index;
}
