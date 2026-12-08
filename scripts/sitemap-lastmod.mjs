import { readFile, writeFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Give search engines the content date each post already publishes.
// A sitemap <lastmod> is added only when the rendered page declares itself as
// the canonical owner and carries exactly one BlogPosting dateModified. Hubs,
// tag archives and pages with external canonicals keep lastmod omitted rather
// than receiving a build timestamp. Run after canonical-paths and before IndexNow.
export async function addSitemapLastmod(dist = 'dist/client', today = new Date()) {
  const origin = 'https://www.rasulkireev.com';
  const maps = (await readdir(dist)).filter(name => /^sitemap-\d+\.xml$/.test(name));
  if (!maps.length) throw new Error('No generated sitemaps found');
  const latest = today.toISOString().slice(0, 10);
  let dated = 0;
  let omitted = 0;
  for (const name of maps.sort()) {
    const xml = await readFile(join(dist, name), 'utf8');
    const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
    let output = '';
    let cursor = 0;
    for (const match of entries) {
      const [entry, body] = match;
      output += xml.slice(cursor, match.index);
      cursor = match.index + entry.length;
      const loc = body.match(/<loc>(.*?)<\/loc>/)?.[1];
      if (!loc) throw new Error('Sitemap entry without loc');
      const page = new URL(loc.replace(/&amp;/g, '&'));
      if (page.origin !== origin || page.search || page.hash) throw new Error('Unexpected sitemap URL');
      const file = resolve(dist, '.' + decodeURIComponent(page.pathname), 'index.html');
      if (!file.startsWith(resolve(dist) + '/')) throw new Error('Invalid page path');
      const html = await readFile(file, 'utf8');
      const date = contentDate(html, page.href);
      const cleaned = body.replace(/<lastmod>.*?<\/lastmod>/g, '');
      if (!date) {
        omitted += 1;
        output += `<url>${cleaned}</url>`;
        continue;
      }
      if (date > latest) throw new Error(`Future content date ${date}: ${page.pathname}`);
      dated += 1;
      const closeLoc = cleaned.indexOf('</loc>') + '</loc>'.length;
      output += `<url>${cleaned.slice(0, closeLoc)}<lastmod>${date}</lastmod>${cleaned.slice(closeLoc)}</url>`;
    }
    output += xml.slice(cursor);
    await writeFile(join(dist, name), output);
  }
  console.log(`Sitemap lastmod: ${dated} content dates, ${omitted} omitted`);
  return { dated, omitted };
}

export function contentDate(html, href) {
  const canonical = html.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"[^>]*>/i)?.[1];
  if (canonical !== href) return null;
  const posts = [];
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try {
      data = JSON.parse(json);
    } catch {
      throw new Error(`Invalid JSON-LD: ${href}`);
    }
    if (data?.['@type'] === 'BlogPosting') posts.push(data);
  }
  if (posts.length !== 1) return null;
  const modified = posts[0].dateModified;
  if (typeof modified !== 'string' || !/^\d{4}-\d{2}-\d{2}(T|$)/.test(modified)) return null;
  const date = modified.slice(0, 10);
  if (Number.isNaN(Date.parse(date + 'T00:00:00Z'))) return null;
  return date;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await addSitemapLastmod();
}
