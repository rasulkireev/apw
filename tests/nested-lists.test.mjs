import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Markdown only nests a list under a numbered item when the child is indented
// to the item's content column ("1. " needs three spaces). With less, the
// sub-items render as extra numbered steps or as a separate list after it.
const ORDERED = /^(\d+[.)])( +)\S/;
const CHILD = /^( +)(\d+[.)]|[-*+])( +)\S/;

export function underIndentedChildren(text) {
  const found = [];
  let fence = false;
  let column = null;
  text.split('\n').forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      fence = !fence;
      column = null;
      return;
    }
    if (fence || !trimmed) return;
    const ordered = ORDERED.exec(line);
    if (ordered) {
      column = ordered[1].length + ordered[2].length;
      return;
    }
    if (line[0] !== ' ') {
      column = null;
      return;
    }
    const child = CHILD.exec(line);
    if (child && column && child[1].length < column) found.push(index + 1);
  });
  return found;
}

function contentFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return contentFiles(path);
    return /\.mdx?$/.test(entry.name) ? [path] : [];
  });
}

test('detects sub-items that would fall out of a numbered step', () => {
  assert.deepEqual(underIndentedChildren('6. Pick one:\n  1. Low heat\n  2. High heat\n'), [2, 3]);
  assert.deepEqual(underIndentedChildren('2. Inspect:\n  - Relevant\n'), [2]);
  assert.deepEqual(underIndentedChildren('6. Pick one:\n   1. Low heat\n   2. High heat\n'), []);
  assert.deepEqual(underIndentedChildren('10. Pick one:\n    - Option\n'), []);
  assert.deepEqual(underIndentedChildren('- Questions:\n  1. What?\n  2. Who?\n'), []);
  assert.deepEqual(underIndentedChildren('1. Step\n\nParagraph\n  - Loose\n'), []);
  assert.deepEqual(underIndentedChildren('```\n1. code\n  - code\n```\n'), []);
});

test('published posts keep sub-items nested under their numbered steps', () => {
  const problems = contentFiles('src/content')
    .map(path => [path, underIndentedChildren(readFileSync(path, 'utf8'))])
    .filter(([, lines]) => lines.length)
    .map(([path, lines]) => `${path}: lines ${lines.join(', ')}`);
  assert.deepEqual(problems, []);
});
