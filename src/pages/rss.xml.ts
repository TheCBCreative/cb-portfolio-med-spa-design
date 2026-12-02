/* RSS feed at /rss.xml On-demand, so a scheduled post enters the feed at its scheduled minute. */
import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { business } from '../lib/content/business';
import { getPublishedPosts, postPath, postDate } from '../lib/content/posts';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();

  return rss({
    title: `${business.name} — Blog`,
    description: 'Placeholder blog for the Cascade Aesthetics concept demo.',
    site: business.url,
    items: posts.map((post) => ({
      title: post.headline,
      pubDate: postDate(post),
      description: post.excerpt ?? '',
      link: postPath(post),
      categories: [...post.tags],
      author: post.authorName,
    })),
    customData: '<language>en-us</language>',
  });
};
