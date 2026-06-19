import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const parser = require('@babel/parser');
const generate = require('@babel/generator').default;

export const traverse = require('@babel/traverse').default;
export const t = require('@babel/types');

const parserPlugins = [
  'asyncGenerators',
  'classProperties',
  'classPrivateMethods',
  'classPrivateProperties',
  'dynamicImport',
  'exportDefaultFrom',
  'exportNamespaceFrom',
  'importMeta',
  'logicalAssignment',
  'nullishCoalescingOperator',
  'numericSeparator',
  'objectRestSpread',
  'optionalChaining',
  'privateIn',
  'topLevelAwait'
];

export function parseJavaScript(sourceCode) {
  return parser.parse(sourceCode, {
    allowReturnOutsideFunction: true,
    errorRecovery: false,
    plugins: parserPlugins,
    sourceType: 'unambiguous'
  });
}

export function parseJavaScriptFragment(sourceCode) {
  return parser.parse(sourceCode, {
    plugins: parserPlugins,
    sourceType: 'script'
  }).program.body;
}

export function generateJavaScript(ast, sourceCode, config) {
  return generate(
    ast,
    {
      comments: false,
      compact: Boolean(config.compact),
      minified: Boolean(config.compact),
      jsescOption: {
        minimal: true
      }
    },
    sourceCode
  ).code;
}
