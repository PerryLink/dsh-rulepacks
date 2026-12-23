#!/usr/bin/env node
// Compute and write SHA-256 checksums into pack.manifest.json for one or all packs.
// Usage: node scripts/update-checksums.mjs [pack-dir]
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sha256(filePath) {
  return 'sha256:' + crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function updateOne(packDir) {
  const manifestPath = path.join(packDir, 'pack.manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const targets = ['sources/sources.json', 'rules/core.json'];
  const checksums = {};
  for (const rel of targets) {
    const abs = path.join(packDir, rel);
    if (fs.existsSync(abs)) checksums[rel] = sha256(abs);
  }
  manifest.checksums = checksums;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`Updated checksums for ${manifest.packId}@${manifest.version}`);
}

const arg = process.argv[2];
if (arg) {
  updateOne(path.resolve(arg));
} else {
  const packsRoot = path.join(REPO, 'packs');
  for (const entry of fs.readdirSync(packsRoot, { withFileTypes: true })) {
    if (entry.isDirectory()) updateOne(path.join(packsRoot, entry.name));
  }
}
