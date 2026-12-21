// @vitest-environment node
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

const API_ROOT = path.dirname(fileURLToPath(import.meta.url));

async function collectHandlerFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_lib') continue;
      files.push(...await collectHandlerFiles(fullPath));
      continue;
    }
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith('.js')) continue;
    if (entry.name.endsWith('.test.js') || entry.name.endsWith('.spec.js')) continue;
    files.push(fullPath);
  }

  return files.sort();
}

describe('Vercel API handlers', () => {
  it('dynamically imports every serverless handler under api/', async () => {
    const handlers = await collectHandlerFiles(API_ROOT);
    expect(handlers.length).toBeGreaterThan(0);

    const failures = [];
    for (const file of handlers) {
      const relativePath = path.relative(API_ROOT, file);
      try {
        const module = await import(pathToFileURL(file).href);
        if (typeof module.default !== 'function') {
          failures.push(`${relativePath}: missing default handler export`);
        }
      } catch (error) {
        failures.push(`${relativePath}: ${error?.message || error}`);
      }
    }

    expect(failures).toEqual([]);
  });
});
