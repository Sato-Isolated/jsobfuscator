import { t, traverse } from '../core/ast.mjs';
import { shouldEncodeStringLiteral } from '../rules/string-safety.mjs';
import { encodeBase64 } from '../utils/base64.mjs';
import { createUniqueProgramName } from '../utils/name-generator.mjs';
import { createStringDecoderRuntimeHelper } from './runtime-helpers.mjs';

export function createStringEncodingPass() {
  return {
    name: 'string-encoding',
    run(ast, context) {
      const config = context.config.strings;
      const encodedStrings = [];
      let helperName = null;

      traverse(ast, {
        Program(path) {
          helperName = createUniqueProgramName(path, `__jso_${context.nextCounter('stringHelper').toString(36)}`);
        },
        StringLiteral(path) {
          if (!shouldEncodeStringLiteral(path, { minLength: config.minLength })) {
            return;
          }

          path.replaceWith(createEncodedStringCall(path.node.value, encodedStrings, helperName));
        },
        TemplateLiteral(path) {
          if (path.parentPath?.isTaggedTemplateExpression()) {
            return;
          }

          path.replaceWith(createTemplateConcatenation(path, encodedStrings, helperName, config.minLength));
        },
        MemberExpression(path) {
          if (path.node.computed || path.node.optional || !t.isIdentifier(path.node.property) || t.isSuper(path.node.object)) {
            return;
          }

          path.node.property = createEncodedStringCall(path.node.property.name, encodedStrings, helperName);
          path.node.computed = true;
          path.skip();
        }
      });

      if (encodedStrings.length > 0) {
        context.addRuntimeHelper(createStringDecoderRuntimeHelper({
          helperName,
          encodedStrings
        }));
      }
    }
  };
}

function createEncodedStringCall(value, encodedStrings, helperName) {
  const index = encodedStrings.length;
  encodedStrings.push(encodeBase64(value));

  return t.callExpression(t.identifier(helperName), [t.numericLiteral(index)]);
}

function createTemplateConcatenation(path, encodedStrings, helperName, minLength) {
  const parts = [];
  const expressions = path.get('expressions');

  path.get('quasis').forEach((quasiPath, index) => {
    const text = quasiPath.node.value.cooked ?? quasiPath.node.value.raw;

    if (text.length > 0) {
      parts.push(createTemplateStringPart(text, encodedStrings, helperName, minLength));
    }

    if (expressions[index]?.node) {
      parts.push(t.cloneNode(expressions[index].node, true));
    }
  });

  if (parts.length === 0) {
    return t.stringLiteral('');
  }

  if (!isStringProducingExpression(parts[0])) {
    parts.unshift(t.stringLiteral(''));
  }

  return parts.slice(1).reduce((left, right) => t.binaryExpression('+', left, right), parts[0]);
}

function createTemplateStringPart(value, encodedStrings, helperName, minLength) {
  if (value.length >= minLength) {
    return createEncodedStringCall(value, encodedStrings, helperName);
  }

  return t.stringLiteral(value);
}

function isStringProducingExpression(node) {
  if (t.isStringLiteral(node)) {
    return true;
  }

  return t.isCallExpression(node) && t.isIdentifier(node.callee);
}
