// Newest first, then title and slug. Entries with the same date must not
// inherit Astro's asynchronous collection load order, which changes between
// builds and makes unchanged pages look edited.
const time = value => value ? new Date(value).valueOf() : 0;
const text = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function newestFirst(...fields) {
  const dated = entry => time(fields.map(field => entry.data[field]).find(Boolean));
  return (a, b) => dated(b) - dated(a)
    || (a.data.title || '').localeCompare(b.data.title || '', 'en')
    || text(a.collection || '', b.collection || '')
    || text(a.slug || '', b.slug || '');
}
