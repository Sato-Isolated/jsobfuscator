import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBuild } from '../lib/build.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

runBuild({ projectRoot }).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
