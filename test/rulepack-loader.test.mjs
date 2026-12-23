import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VALIDATE_SCRIPT = path.join(REPO, 'scripts', 'validate-pack.mjs');

test('both pilot rulepacks validate with 0 errors and 0 warnings', () => {
  for (const packName of ['pack-cn-nsfc-form', 'pack-cn-archive']) {
    const out = execFileSync(process.execPath, [VALIDATE_SCRIPT, path.join(REPO, 'packs', packName)], {
      cwd: REPO,
      encoding: 'utf8',
    });
    assert.match(out, /0 errors, 0 warnings/);
  }
});

test('validate-pack rejects a pack containing an executable .js file', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rulepack-exec-test-'));
  try {
    fs.cpSync(path.join(REPO, 'packs', 'pack-cn-nsfc-form'), tmpDir, { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'evil.js'), 'console.log("nope");\n', 'utf8');

    assert.throws(() => {
      execFileSync(process.execPath, [VALIDATE_SCRIPT, tmpDir], { cwd: REPO, stdio: 'pipe' });
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('validate-pack rejects an evalContract with advisoryOnly !== true', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rulepack-eval-test-'));
  try {
    fs.cpSync(path.join(REPO, 'packs', 'pack-cn-nsfc-form'), tmpDir, { recursive: true });
    const manifestPath = path.join(tmpDir, 'pack.manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.evalContract.advisoryOnly = false;
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    assert.throws(() => {
      execFileSync(process.execPath, [VALIDATE_SCRIPT, tmpDir], { cwd: REPO, stdio: 'pipe' });
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
