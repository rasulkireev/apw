import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../src/content/articles/10-year-reading-plan.mdx', import.meta.url), 'utf8');
const years = source.split(/^### Year \d+$/m).slice(1);

// Named above the list as readings without a free text.
const withoutText = [
  'Nicomachus', 'Pascal: Treatise on the Arithmetical Triangle', 'Pascal: The Great Experiment',
  'Ptolemy', 'Copernicus', 'Kepler',
];

test('every numbered reading links to a text, directly or through its sub-items', () => {
  assert.equal(years.length, 10);
  for (const [index, year] of years.entries()) {
    const readings = year.split(/^(?=\d+\. )/m).slice(1);
    assert.ok(readings.length >= 18, `Year ${index + 1} has ${readings.length} readings`);
    for (const reading of readings) {
      const linked = /\]\(https?:\/\//.test(reading);
      const name = reading.replace(/^\d+\.\s+/, '');
      assert.equal(linked, !withoutText.some(entry => name.startsWith(entry)), `Year ${index + 1}: ${name.slice(0, 60)}`);
    }
  }
});

test('links avoid Internet Classics Archive pages that stop partway through the work', () => {
  // The site cuts pages at about 100 KB. Checked 2026-12-24.
  const cutOff = ['Plutarch/lycurgus.html', 'Plutarch/alexandr.html', 'Plutarch/caesar.html', 'Plato/stateman.html',
    'Plato/theatu.html', 'Plato/phaedo.html', 'Plato/philebus.html', 'Plato/gorgias.html', 'Plato/sophist.html',
    'Plato/symposium.html', 'Sophocles/oedipus.html', 'Sophocles/ajax.html', 'Aeschylus/agamemnon.html',
    'Euripides/medea.html', 'Euripides/hippolytus.html', 'Euripides/bacchan.html', 'Aristotle/physics.4.iv.html',
    'Antoninus/meditations.html'];
  for (const page of cutOff) assert.ok(!source.includes(`classics.mit.edu/${page}`), page);
});
