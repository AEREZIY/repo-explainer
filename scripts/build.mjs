import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

await import('./gen-icons.mjs');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');
const TARGETS = ['chrome', 'firefox'];
const JS_FILES = ['explainer.js', 'content.js'];

for (const target of TARGETS) {
  const manifestPath = join(ROOT, 'manifests', `${target}.json`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const outDir = join(DIST, target);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  for (const file of JS_FILES) {
    copyFileSync(join(SRC, file), join(outDir, file));
  }

  const iconNames = Object.values(manifest.icons || {});
  if (iconNames.length) {
    mkdirSync(join(outDir, 'icons'), { recursive: true });
    for (const icon of iconNames) {
      const from = join(SRC, icon);
      if (!existsSync(from)) throw new Error(`Missing icon: ${from}`);
      copyFileSync(from, join(outDir, icon));
    }
  }

  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const scripts = manifest.content_scripts || [];
  for (const entry of scripts) {
    for (const file of entry.js || []) {
      if (!existsSync(join(outDir, file))) throw new Error(`Missing content script in ${target}: ${file}`);
    }
  }

  console.log(`Built dist/${target} (${target === 'firefox' ? 'Firefox' : 'Chrome/Edge'}): manifest.json, ${JS_FILES.join(', ')}, ${iconNames.length} icons`);
}
