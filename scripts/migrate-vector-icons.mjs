

import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = join(fileURLToPath(import.meta.url), '..');

function walk(dir, extnames, ignoreDirs = ['.', 'node_modules', 'dist', '.expo']) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!ignoreDirs.some((d) => entry.name.startsWith(d))) {
        results.push(...walk(full, extnames, ignoreDirs));
      }
    } else if (extnames.includes(extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

const IONICONS_RE =
  /import\s*\{\s*Ionicons\s*\}\s*from\s*(['"])@expo\/vector-icons\1;?\s*$/gm;

const projectRoot = join(__dirname, '..');
const files = walk(projectRoot, ['.ts', '.tsx']);

let changed = 0;

for (const file of files) {
  const content = readFileSync(file, 'utf8');
  const updated = content.replace(IONICONS_RE, (match, quote) => {
    return `import Ionicons from ${quote}@expo/vector-icons/Ionicons${quote};`;
  });

  if (updated !== content) {
    writeFileSync(file, updated, 'utf8');
    console.log(`✅ ${file.replace(projectRoot + '/', '')}`);
    changed++;
  }
}

console.log(`\n🎯 Done! ${changed} files updated.`);
