import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseReadingPlan, readingKey, readingPlanCsv } from '../src/lib/reading-plan.mjs';

const source = readFileSync(new URL('../src/content/articles/10-year-reading-plan.mdx', import.meta.url), 'utf8');
const readings = parseReadingPlan(source);

test('every year of the plan is in the list, with clean titles', () => {
  for (let year = 1; year <= 10; year++) {
    assert.ok(readings.filter(reading => reading.year === year).length >= 18, `Year ${year}`);
  }
  for (const { title } of readings) assert.doesNotMatch(title, /~~|\]\(|\(\s*\)|[;:]$|^\s*$/, title);
});

test('every reading has its own key, so one tick never marks two readings', () => {
  const keys = readings.map(({ year, title }) => readingKey(year, title));
  assert.equal(new Set(keys).size, keys.length);
});

test('sub-items take the author from the item above and its link when they have none', () => {
  const plan = parseReadingPlan([
    '### Year 1', '1. ~~Plato~~: Meno ([Text](https://a.test/1), [My Notes](/meno))',
    '4. Montaigne: Essays ([Text](https://a.test/2))', '    - Of Cannibals', '    - Of Pedantry ([Text](https://a.test/3));',
    '</FoldableParagraph>',
  ].join('\n'));
  assert.deepEqual(plan, [
    { year: 1, number: 1, title: 'Plato: Meno', links: ['https://a.test/1'] },
    { year: 1, number: 2, title: 'Montaigne: Essays: Of Cannibals', links: ['https://a.test/2'] },
    { year: 1, number: 2, title: 'Montaigne: Essays: Of Pedantry', links: ['https://a.test/3'] },
  ]);
});

test('the spreadsheet has one row per reading and quotes commas', () => {
  const csv = readingPlanCsv(readings);
  assert.ok(csv.startsWith('\ufeffYear,Number,Reading,Done,Free text\r\n'));
  assert.equal(csv.trim().split('\r\n').length, readings.length + 1);
  assert.match(csv, /\r\n10,9,Shakespeare: The Life of King Henry V,,https:/);
  assert.match(csv, /\r\n2,2,"Aeschylus: Agamemnon, Choephoroe, Eumenides",,https:/);
});
