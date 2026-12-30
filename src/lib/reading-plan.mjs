// One list of readings for the page checklist, its spreadsheet and the tests.
// A reading is a line you can tick off: a numbered item, or each sub-item when it has some.

// Ticks are stored under this key in the reader's browser. It comes from the title, not the
// position, so new links and notes don't lose anyone's ticks. Renaming a reading does.
export function readingKey(year, title) {
  const slug = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${year}/${slug}`;
}

export function joinTitle(parent, own) {
  return parent ? `${parent.replace(/[:;\s]+$/, '')}: ${own}` : own;
}

export function cleanTitle(text) {
  // A number range can break across lines after its hyphen.
  return text.replace(/~~/g, '').replace(/(\d-)\s+(?=\d)/g, '$1').replace(/\s+/g, ' ').trim().replace(/[;:]$/, '').trim();
}

function parseLine(markdown) {
  const links = [...markdown.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map(match => match[1]);
  // The links sit in one bracketed group: "([Text](...), [My Notes](...))".
  const title = cleanTitle(markdown.replace(/\s*\((?:\[[^\]]*\]\([^)]*\)(?:,\s*)?)+\)/g, ''));
  return { title, links };
}

export function parseReadingPlan(source) {
  const readings = [];
  source.split(/^### Year \d+$/m).slice(1).forEach((section, index) => {
    const list = section.split('</FoldableParagraph>')[0];
    // The rendered list numbers its items from 1, whatever the numbers in the file say.
    list.split(/^(?=\d+\. )/m).slice(1).forEach((item, position) => {
      const [first, ...children] = item.replace(/^\d+\.\s+/, '').split(/^\s+- /m);
      const parent = parseLine(first);
      const place = { year: index + 1, number: position + 1 };
      if (!children.length) readings.push({ ...place, ...parent });
      for (const child of children.map(parseLine)) {
        readings.push({
          ...place,
          title: joinTitle(parent.title, child.title),
          links: child.links.length ? child.links : parent.links,
        });
      }
    });
  });
  return readings;
}

const cell = value => /[",\n]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value);

export function readingPlanCsv(readings) {
  const rows = [
    ['Year', 'Number', 'Reading', 'Done', 'Free text'],
    ...readings.map(({ year, number, title, links }) => [year, number, title, '', links.join(' ')]),
  ];
  // Excel needs the byte order mark to read the accents.
  return '\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
