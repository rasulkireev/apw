import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// A pasted URL that keeps a second scheme ("http://https://example.com")
// sends readers to a host called "https" and fails for everyone.
const DOUBLED_SCHEME = /https?:\/\/https?:?\/\//gi;

export function malformedLinks(text) {
  const found = [];
  text.split('\n').forEach((line, index) => {
    for (const match of line.matchAll(DOUBLED_SCHEME)) found.push(`${index + 1}: ${match[0]}`);
  });
  return found;
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(mdx?|astro)$/.test(entry.name) ? [path] : [];
  });
}

test('detects links that repeat the URL scheme', () => {
  assert.deepEqual(malformedLinks('* [GraphQL](http://https://graphql.org/)'), ['1: http://https://']);
  assert.deepEqual(malformedLinks('[a](http://https//example.com)'), ['1: http://https//']);
  assert.deepEqual(malformedLinks('[a](https://example.com/https://b)'), []);
});

test('posts and pages have no links with a repeated scheme', () => {
  const problems = sourceFiles('src').flatMap(path =>
    malformedLinks(readFileSync(path, 'utf8')).map(line => `${path}:${line}`),
  );
  assert.deepEqual(problems, []);
});
