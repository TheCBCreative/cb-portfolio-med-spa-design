import { getEntry } from 'astro:content';
import { requireEntry } from '../content/content-collections';
import { buildServiceIndex } from './service-index';

export async function loadServiceSearch() {
  const page = requireEntry(await getEntry('servicesPageCopy', 'services'), 'servicesPageCopy', 'services').data;
  const { search: index } = await buildServiceIndex(page.concerns.tiles);
  return { search: page.search, index };
}
