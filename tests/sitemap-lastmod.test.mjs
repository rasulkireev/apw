import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addSitemapLastmod } from '../scripts/sitemap-lastmod.mjs';
import { buildManifest } from '../scripts/indexnow.mjs';

const origin = 'https://www.rasulkireev.com';
const post = (canonical, modified) => `<html><head><link rel="canonical" href="${canonical}">` +
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', datePublished: '2022-06-04T00:00:00.000Z', dateModified: modified })}</script>` +
  '</head><body>Unchanged text</body></html>';

async function fixture(pages, run) {
  const dir = await mkdtemp(join(tmpdir(), 'apw-lastmod-'));
  try {
    for (const [path, html] of pages) {
      const folder = join(dir, decodeURIComponent(path));
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, 'index.html'), html);
    }
    await writeFile(join(dir, 'sitemap-0.xml'), '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      pages.map(([path]) => `<url><loc>${origin}${path.replace(/\/$/, path === '/' || path.startsWith('/tag/') || path === '/book-notes/' ? '/' : '')}</loc></url>`).join('') + '</urlset>');
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('posts publish their existing content date; hubs, tags and external canonicals stay undated', async () => {
  const pages = [
    ['/', `<link rel="canonical" href="${origin}/">`],
    ['/book-notes/', `<link rel="canonical" href="${origin}/book-notes/">`],
    ['/tag/Personal%20Finance/', `<link rel="canonical" href="${origin}/tag/Personal%20Finance/">`],
    ['/happy-sleeper/', post(`${origin}/happy-sleeper`, '2026-10-27T00:00:00.000Z')],
    ['/syndicated/', post('https://builtwithdjango.com/blog/syndicated', '2026-01-02T00:00:00.000Z')],
  ];
  await fixture(pages, async dist => {
    const before = await readFile(join(dist, 'happy-sleeper/index.html'), 'utf8');
    assert.deepEqual(await addSitemapLastmod(dist, new Date('2026-12-08T12:00:00Z')), { dated: 1, omitted: 4 });
    const xml = await readFile(join(dist, 'sitemap-0.xml'), 'utf8');
    assert.ok(xml.includes(`<url><loc>${origin}/happy-sleeper</loc><lastmod>2026-10-27</lastmod></url>`));
    assert.equal((xml.match(/<lastmod>/g) || []).length, 1);
    assert.ok(xml.includes(`<url><loc>${origin}/tag/Personal%20Finance/</loc></url>`));
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?><urlset'));
    assert.equal(await readFile(join(dist, 'happy-sleeper/index.html'), 'utf8'), before, 'page HTML is not rewritten');

    await addSitemapLastmod(dist, new Date('2026-12-08T12:00:00Z'));
    assert.equal(await readFile(join(dist, 'sitemap-0.xml'), 'utf8'), xml, 'repeated runs are stable');
    const manifest = await buildManifest(dist, 'test-revision');
    assert.equal(Object.keys(manifest.pages).length, 5, 'IndexNow still reads every sitemap location');
  });
});

test('ambiguous or invalid post dates are omitted, future dates fail the build', async () => {
  const twoPosts = post(`${origin}/two`, '2026-01-01T00:00:00.000Z').replace('</head>',
    `<script type="application/ld+json">${JSON.stringify({ '@type': 'BlogPosting', dateModified: '2026-02-02' })}</script></head>`);
  await fixture([
    ['/two/', twoPosts],
    ['/bad/', post(`${origin}/bad`, 'not a date')],
  ], async dist => {
    assert.deepEqual(await addSitemapLastmod(dist, new Date('2026-12-08')), { dated: 0, omitted: 2 });
  });
  await fixture([['/future/', post(`${origin}/future`, '2027-01-01T00:00:00.000Z')]], async dist => {
    await assert.rejects(addSitemapLastmod(dist, new Date('2026-12-08')), /Future content date/);
  });
});
