import { createPipeline } from './core/pipeline.mjs';

export { createPipeline };

export function obfuscateJavaScript(sourceCode, config = {}) {
  return createPipeline(config).run(sourceCode);
}
