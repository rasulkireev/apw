import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const page = readFileSync(join(root, 'src/pages/[...slug].astro'), 'utf8');
const booksDir = join(root, 'src/content/books');

function bookSlugs() {
  return new Set(readdirSync(booksDir)
    .filter(name => /\.mdx?$/.test(name))
    .map(name => {
      const match = /^slug:\s*["']?([^"'\n]+?)["']?\s*$/m.exec(readFileSync(join(booksDir, name), 'utf8'));
      return match ? match[1] : name.replace(/\.mdx?$/, '');
    }));
}

function readingPaths() {
  return [...page.matchAll(/\{\s*slugs:\s*\[([^\]]*)\],\s*heading:\s*'([^']+)'\s*\}/g)]
    .map(([, list, heading]) => ({ heading, slugs: [...list.matchAll(/'([^']+)'/g)].map(m => m[1]) }));
}

// A mistyped slug silently drops a review from its reading path instead of failing the build.
test('every hand-picked reading path names existing book notes', () => {
  const known = bookSlugs();
  const paths = readingPaths();
  assert.ok(paths.length >= 4, 'reading paths were not found in [...slug].astro');
  for (const { heading, slugs } of paths) {
    assert.ok(slugs.length >= 2, `${heading} needs at least two books`);
    for (const slug of slugs) assert.ok(known.has(slug), `${heading} lists unknown book slug "${slug}"`);
  }
});

const dist = join(root, 'dist/client');
const built = join(dist, 'how-to-read-a-book/index.html');

function assertLinkedGroup(group, heading) {
  for (const slug of group) {
    const html = readFileSync(join(dist, slug, 'index.html'), 'utf8');
    assert.ok(html.includes(heading), `${slug} should show "${heading}"`);
    for (const other of group.filter(s => s !== slug)) {
      assert.ok(html.includes(`href="/${other}"`), `${slug} should link to ${other}`);
    }
    assert.ok(!html.includes(`<a href="/${slug}" class="text-blue-700`), `${slug} should not link to itself`);
  }
}

test('Great Books reading notes link to one another in the build', { skip: !existsSync(built) && 'run after pnpm run build' }, () => {
  assertLinkedGroup(['how-to-read-a-book', 'the-great-conversation', 'apology-plato'], 'More Great Books reading notes');
});

test('personal finance book notes link to one another in the build', { skip: !existsSync(built) && 'run after pnpm run build' }, () => {
  assertLinkedGroup(['richest-man-in-babylon', 'algebra-of-wealth', 'millionaire-fastlane'], 'More personal finance book notes');
});
