import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { feedItem } from '../utils/discovery-urls.mjs';
import { newestFirst } from '../lib/content-order.mjs';


export async function GET(context) {
  const articleEntries = await getCollection('articles');
  const bookEntries = await getCollection('books');
  const tutorialEntries = await getCollection('tutorials');

  const entries = [
    ...articleEntries,
    ...bookEntries,
    ...tutorialEntries
  ].sort(newestFirst('dateCreated'));

  return rss({
    title: "Rasul's Blog",
    description: "Rasul's thoughts on things",
    site: context.site,
    items: entries.map((post) => feedItem(post, context.site)),
  });
}
