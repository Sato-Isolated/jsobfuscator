import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { runBuild } from '../lib/build.mjs';

test('build obfuscates JavaScript and copies non-JavaScript files', async () => {
  const projectRoot = await mkdtemp(path.join(tmpdir(), 'jsobfuscator-'));
  const srcDir = path.join(projectRoot, 'src');

  await mkdir(srcDir, { recursive: true });
  await writeFile(path.join(projectRoot, 'obfuscator.config.json'), JSON.stringify({
    inputDir: 'src',
    outputDir: 'dist',
    clean: true,
    compact: true,
    copyNonJavaScript: true,
    mangle: {
      enabled: true,
      topLevel: false,
      reservedNames: []
    },
    strings: {
      enabled: true,
      minLength: 4,
      encoding: 'base64'
    }
  }, null, 2));
  await writeFile(path.join(srcDir, 'app.js'), `
function run() {
  const message = "build secret string";
  globalThis.__message = message;
}
run();
`);
  await writeFile(path.join(srcDir, 'asset.txt'), 'asset content');

  const summary = await runBuild({ projectRoot });
  const builtCode = await readFile(path.join(projectRoot, 'dist', 'app.js'), 'utf8');
  const copiedAsset = await readFile(path.join(projectRoot, 'dist', 'asset.txt'), 'utf8');
  const sandbox = { Buffer, globalThis: {} };

  vm.runInNewContext(builtCode, sandbox);

  assert.equal(summary.obfuscated, 1);
  assert.equal(summary.copied, 1);
  assert.equal(copiedAsset, 'asset content');
  assert.equal(sandbox.globalThis.__message, 'build secret string');
  assert.equal(builtCode.includes('build secret string'), false);
});
