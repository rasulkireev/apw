import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// "## Title {#id}" is Pandoc/Hugo syntax. Astro prints "{#id}" as text and
// builds a different id, so links to #id lead nowhere.
const HEADING_ID = /^#{1,6} .*\{#[\w-]+\}\s*$/;

function contentFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return contentFiles(path);
    return /\.mdx?$/.test(entry.name) ? [path] : [];
  });
}

test('detects heading ids that Astro would print as text', () => {
  assert.ok(HEADING_ID.test('## Highlights {#highlights}'));
  assert.ok(!HEADING_ID.test('## Highlights'));
});

test('posts contain no {#id} headings', () => {
  const problems = contentFiles('src/content').filter(path =>
    readFileSync(path, 'utf8').split('\n').some(line => HEADING_ID.test(line)));
  assert.deepEqual(problems, []);
});
