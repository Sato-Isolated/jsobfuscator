import { normalizeConfig } from '../config/schema.mjs';
import { createControlFlowFlatteningPass } from '../passes/control-flow-flattening.mjs';
import { createDeadBranchInjectionPass } from '../passes/dead-branch-injection.mjs';
import { createHelperIndirectionPass } from '../passes/helper-indirection.mjs';
import { createLiteralPoisoningPass } from '../passes/literal-poisoning.mjs';
import { createMangleBindingsPass } from '../passes/mangle-bindings.mjs';
import { createNameNoisePass } from '../passes/name-noise.mjs';
import { createOpaquePredicatesPass } from '../passes/opaque-predicates.mjs';
import { createRuntimeHelpersPass } from '../passes/runtime-helpers.mjs';
import { createStringEncodingPass } from '../passes/string-encoding.mjs';
import { generateJavaScript, parseJavaScript } from './ast.mjs';
import { createContext } from './context.mjs';

export function createPipeline(config = {}) {
  const normalizedConfig = normalizeConfig(config);
  const passes = [];

  if (normalizedConfig.poisoning.enabled && normalizedConfig.poisoning.nameNoise.enabled) {
    passes.push(createNameNoisePass());
  }

  if (normalizedConfig.mangle.enabled) {
    passes.push(createMangleBindingsPass());
  }

  if (normalizedConfig.strings.enabled) {
    passes.push(createStringEncodingPass());
  }

  if (normalizedConfig.poisoning.enabled && normalizedConfig.poisoning.literalMixing.enabled) {
    passes.push(createLiteralPoisoningPass());
  }

  if (normalizedConfig.controlFlow.enabled && normalizedConfig.controlFlow.opaquePredicates.enabled) {
    passes.push(createOpaquePredicatesPass());
  }

  if (normalizedConfig.poisoning.enabled && normalizedConfig.poisoning.deadBranches.enabled) {
    passes.push(createDeadBranchInjectionPass());
  }

  if (normalizedConfig.controlFlow.enabled && normalizedConfig.controlFlow.flattening.enabled) {
    passes.push(createControlFlowFlatteningPass());
  }

  if (normalizedConfig.poisoning.enabled && normalizedConfig.poisoning.helperIndirection.enabled) {
    passes.push(createHelperIndirectionPass());
  }

  passes.push(createRuntimeHelpersPass());

  return new ObfuscationPipeline(normalizedConfig, passes);
}

export class ObfuscationPipeline {
  constructor(config, passes) {
    this.config = config;
    this.passes = passes;
  }

  run(sourceCode, options = {}) {
    const ast = parseJavaScript(sourceCode);
    const context = createContext({
      config: this.config,
      filename: options.filename
    });

    for (const pass of this.passes) {
      pass.run(ast, context);
    }

    return {
      code: generateJavaScript(ast, sourceCode, this.config)
    };
  }
}
