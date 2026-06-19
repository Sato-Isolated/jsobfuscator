import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizeConfig } from './schema.mjs';

export async function loadConfigFromFile(projectRoot, configFile = 'obfuscator.config.json') {
  const configPath = path.resolve(projectRoot, configFile);
  const configContent = await readFile(configPath, 'utf8');
  let parsedConfig;

  try {
    parsedConfig = JSON.parse(configContent);
  } catch (error) {
    throw new Error(`Invalid JSON in ${path.relative(projectRoot, configPath)}: ${error.message}`);
  }

  try {
    return normalizeConfig(parsedConfig);
  } catch (error) {
    throw new Error(`${path.relative(projectRoot, configPath)}: ${error.message}`);
  }
}
