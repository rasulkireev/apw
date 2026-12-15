import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Notes written in Obsidian can carry [[Page]] links. Markdown does not
// resolve them, so they render as literal brackets instead of a link.
// "[[1]](url)" is an ordinary link whose text is "[1]" and is allowed.
const WIKILINK = /\[\[[^\]\n]+\]\](?!\()/g;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

export function unresolvedWikilinks(text) {
  const found = [];
  let fence = null;
  text.split('\n').forEach((line, index) => {
    const marker = FENCE.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      return;
    }
    if (marker) {
      fence = marker[1];
      return;
    }
    if (/^( {4}|\t)/.test(line)) return;
    const prose = line.replace(/(`+)[^`]*?\1/g, '');
    for (const match of prose.matchAll(WIKILINK)) found.push(`${index + 1}: ${match[0]}`);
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

test('detects wiki-style links that Markdown would print as brackets', () => {
  assert.deepEqual(unresolvedWikilinks('I think [[The Way of the Superior Man]] helps.'), ['1: [[The Way of the Superior Man]]']);
  assert.deepEqual(unresolvedWikilinks('Good in [[2024 in Review | 2024]].'), ['1: [[2024 in Review | 2024]]']);
  assert.deepEqual(unresolvedWikilinks('Fleeting notes [[1]](https://example.com).'), []);
  assert.deepEqual(unresolvedWikilinks('[The Way of the Superior Man](/way-of-superior-man)'), []);
  assert.deepEqual(unresolvedWikilinks('```python\nx = df[[\'position\']]\n```\n'), []);
  assert.deepEqual(unresolvedWikilinks('    x = df[[\'position\']]\n'), []);
  assert.deepEqual(unresolvedWikilinks('Use `[[Note]]` syntax.'), []);
});

test('published posts contain no unresolved wiki-style links', () => {
  const problems = contentFiles('src/content')
    .map(path => [path, unresolvedWikilinks(readFileSync(path, 'utf8'))])
    .filter(([, found]) => found.length)
    .map(([path, found]) => `${path}: ${found.join('; ')}`);
  assert.deepEqual(problems, []);
});
