import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// An old import renamed the frontmatter "date" field to "dateCreated" and
// "dateUpdated". It also rewrote "date" inside post text ("updateCreated",
// "up to dateCreated") and printed each of those lines twice.
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const GARBLED = /[A-Za-z]dateCreated|dateCreated[a-z]|\bdateCreated\b/;

function body(text) {
  const lines = text.split('\n');
  if (lines[0].trim() !== '---') return { lines, offset: 0 };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  return { lines: lines.slice(end + 1), offset: end + 1 };
}

export function migrationArtifacts(text) {
  const { lines, offset } = body(text);
  const found = [];
  let fence = false;
  lines.forEach((line, index) => {
    if (FENCE.test(line)) fence = !fence;
    const number = index + offset + 1;
    if (line.includes('dateCreated') && line === lines[index - 1]) found.push(`${number}: repeated line`);
    // Code samples may legitimately name a field dateCreated.
    if (!fence && GARBLED.test(line.replace(/(`+)[^`]*?\1/g, ''))) found.push(`${number}: ${line.match(/[A-Za-z]*dateCreated[A-Za-z]*/)[0]}`);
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

test('detects text garbled by the old date field import', () => {
  const frontmatter = '---\ndateCreated: 2020-01-01\ndateUpdated: 2020-01-01\n---\n';
  assert.deepEqual(migrationArtifacts(`${frontmatter}I will update this post.\n`), []);
  assert.deepEqual(migrationArtifacts(`${frontmatter}I will updateCreated this post.\n`), ['5: updateCreated']);
  assert.deepEqual(migrationArtifacts(`${frontmatter}Always up to dateCreated\n`), ['5: dateCreated']);
  const code = '```python\n    dateCreated = models.DateTimeField()\n    dateCreated = models.DateTimeField()\n```\n';
  assert.deepEqual(migrationArtifacts(`${frontmatter}${code}`), ['7: repeated line']);
  assert.deepEqual(migrationArtifacts(`${frontmatter}\`\`\`python\n    dateCreated = models.DateTimeField()\n\`\`\`\n`), []);
});

test('published posts carry no text garbled by the old date field import', () => {
  const problems = contentFiles('src/content')
    .map(path => [path, migrationArtifacts(readFileSync(path, 'utf8'))])
    .filter(([, found]) => found.length)
    .map(([path, found]) => `${path}: ${found.join('; ')}`);
  assert.deepEqual(problems, []);
});
