import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const robots = await readFile(new URL('../public/robots.txt', import.meta.url), 'utf8');

test('robots.txt allows every crawler and blocks nothing', () => {
  const lines = robots.split('\n').map(line => line.trim()).filter(Boolean);
  assert.ok(lines.includes('User-agent: *'));
  assert.ok(lines.includes('Allow: /'));
  for (const line of lines) {
    if (!/^disallow:/i.test(line)) continue;
    assert.equal(line.replace(/^disallow:/i, '').trim(), '', `unexpected block: ${line}`);
  }
});

test('robots.txt advertises the canonical generated sitemap index', () => {
  const sitemaps = [...robots.matchAll(/^Sitemap:\s*(\S+)\s*$/gim)].map(match => match[1]);
  assert.deepEqual(sitemaps, ['https://www.rasulkireev.com/sitemap-index.xml']);
});
