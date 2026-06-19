import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadConfigFromFile } from './config/load-config.mjs';
import { createPipeline } from './index.mjs';

export async function runBuild({ projectRoot, configFile = 'obfuscator.config.json' }) {
  const config = await loadConfigFromFile(projectRoot, configFile);
  const pipeline = createPipeline(config);
  const inputDir = path.resolve(projectRoot, config.inputDir);
  const outputDir = path.resolve(projectRoot, config.outputDir);

  if (config.clean) {
    await rm(outputDir, { recursive: true, force: true });
  }

  await mkdir(outputDir, { recursive: true });

  const files = await collectFiles(inputDir);
  const results = [];

  for (const sourcePath of files) {
    const relativePath = path.relative(inputDir, sourcePath);
    const outputPath = path.join(outputDir, relativePath);
    const extension = path.extname(sourcePath).toLowerCase();

    await mkdir(path.dirname(outputPath), { recursive: true });

    if (extension !== '.js') {
      if (!config.copyNonJavaScript) {
        continue;
      }

      await copyFile(sourcePath, outputPath);
      results.push({ relativePath, type: 'copied' });
      continue;
    }

    const sourceCode = await readFile(sourcePath, 'utf8');
    const obfuscated = pipeline.run(sourceCode, { filename: relativePath });

    await writeFile(outputPath, obfuscated.code, 'utf8');
    results.push({ relativePath, type: 'obfuscated' });
  }

  const summary = {
    total: results.length,
    obfuscated: results.filter((result) => result.type === 'obfuscated').length,
    copied: results.filter((result) => result.type === 'copied').length,
    results
  };

  console.log(`Built ${summary.total} file(s) into ${config.outputDir}/.`);
  console.log(`Obfuscated: ${summary.obfuscated}`);
  console.log(`Copied: ${summary.copied}`);

  return summary;
}

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...await collectFiles(absolutePath));
      continue;
    }

    if (entry.isFile()) {
      files.push(absolutePath);
    }
  }

  return files;
}
