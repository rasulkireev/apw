import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { newestFirst } from '../src/lib/content-order.mjs';

const entry = (slug, title, dateCreated, dateUpdated, collection = 'articles') =>
  ({ slug, collection, data: { title, dateCreated, dateUpdated } });

test('newest entries come first and ties do not depend on load order', () => {
  const entries = [
    entry('new', 'Zulu', new Date('2026-02-01')),
    entry('b', 'Alpha', new Date('2026-01-01')),
    entry('a', 'Same', new Date('2026-01-01')),
    entry('c', 'Same', new Date('2026-01-01')),
    entry('a', 'Same', new Date('2026-01-01'), undefined, 'books'),
  ];
  const expected = ['articles/new', 'articles/b', 'articles/a', 'articles/c', 'books/a'];
  for (const input of [entries, [...entries].reverse()]) {
    for (let i = 0; i < input.length; i++) {
      const rotated = [...input.slice(i), ...input.slice(0, i)];
      assert.deepEqual(rotated.sort(newestFirst('dateCreated')).map(e => `${e.collection}/${e.slug}`), expected);
    }
  }
});

test('the first available date field wins and undated entries go last', () => {
  const entries = [
    { slug: 'undated', data: {} },
    entry('created', 'Created', new Date('2026-03-01')),
    entry('updated', 'Updated', new Date('2020-01-01'), new Date('2026-04-01')),
  ];
  assert.deepEqual(entries.sort(newestFirst('dateUpdated', 'dateCreated')).map(e => e.slug),
    ['updated', 'created', 'undated']);
});

test('pages and feeds that list entries use the shared order', async () => {
  for (const file of ['articles.astro', 'tutorials.astro', 'prompts.astro', 'recipes.astro',
    'tag/[tag].astro', 'rss.xml.js', 'django-rss.xml.js', 'llms.txt.js']) {
    const source = await readFile(new URL(`../src/pages/${file}`, import.meta.url), 'utf8');
    assert.match(source, /\.sort\(newestFirst\('date/, file);
  }
});
