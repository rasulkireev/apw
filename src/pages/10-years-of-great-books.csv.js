import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseReadingPlan, readingPlanCsv } from '../lib/reading-plan.mjs';

// The spreadsheet linked from /10-years-of-great-books, built from the same list as the page.
export function GET() {
  const source = readFileSync(join(process.cwd(), 'src/content/articles/10-year-reading-plan.mdx'), 'utf8');
  return new Response(readingPlanCsv(parseReadingPlan(source)), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
