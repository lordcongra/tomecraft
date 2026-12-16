import fs from 'node:fs/promises';
import path from 'node:path';

const MAX_LINES = 400;
const TARGET_EXTENSIONS = new Set(['.ts', '.tsx', '.css']);
const SRC_DIR = path.resolve(process.cwd(), 'src');

/**
 * Recursively collect all files matching TARGET_EXTENSIONS under a directory.
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function collectFiles(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }

  const results = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectFiles(fullPath)));
    } else if (entry.isFile() && TARGET_EXTENSIONS.has(path.extname(entry.name))) {
      results.push(fullPath);
    }
  }
  return results;
}

async function main() {
  const files = await collectFiles(SRC_DIR);
  const violations = [];

  for (const filePath of files) {
    const content = await fs.readFile(filePath, 'utf8');
    const lineCount = content.length === 0 ? 0 : content.split(/\r?\n/).length;
    if (lineCount > MAX_LINES) {
      violations.push({
        file: path.relative(process.cwd(), filePath).replaceAll('\\', '/'),
        lines: lineCount,
      });
    }
  }

  if (violations.length > 0) {
    console.error(`[check:size] Found ${violations.length} file(s) exceeding ${MAX_LINES} lines:`);
    for (const v of violations) {
      console.error(`  - ${v.file}: ${v.lines} lines`);
    }
    process.exit(1);
  }

  console.log(`[check:size] OK (${files.length} file(s) checked, all <= ${MAX_LINES} lines).`);
}

main().catch((err) => {
  console.error('[check:size] Unexpected error:', err);
  process.exit(1);
});
