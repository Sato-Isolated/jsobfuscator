export function createNameNoisePass() {
  return {
    name: 'name-noise',
    run(_ast, context) {
      context.enableNameNoise();
    }
  };
}
