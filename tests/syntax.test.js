// The interface runs only in a browser, so at least check that every file can be parsed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

test('all files of the interface are valid modules', () => {
  const root = new URL('../js/', import.meta.url).pathname;
  for (const f of readdirSync(root, { recursive: true }).filter((n) => String(n).endsWith('.js'))) assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', root + f], { stdio: 'pipe' }), String(f));
});
