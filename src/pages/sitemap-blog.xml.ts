/* Blog sitemap at /sitemap-blog.xml: every post and tag page. */
import type { APIRoute } from 'astro';
import { business } from '../lib/content/business';
import { getPublishedPosts, postPath, tagPath } from '../lib/content/posts';

export const prerender = true;

function entry(path: string, lastmod?: Date): string {
  const loc = new URL(path, business.url).toString();
  return `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod.toISOString()}</lastmod>` : ''}</url>`;
}

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const tags = [...new Set(posts.flatMap((post) => post.tags))];
  const newestEdit = posts.length ? new Date(Math.max(...posts.map((post) => post.updatedAt.getTime()))) : undefined;
  const urls = [
    entry('/blog/', newestEdit),
    ...posts.map((post) => entry(postPath(post), post.updatedAt)),
    ...tags.map((tag) => entry(tagPath(tag))),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
