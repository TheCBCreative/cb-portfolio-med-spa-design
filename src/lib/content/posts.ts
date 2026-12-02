/* Blog data access and display helpers. */

import { getReadingTime as coreReadingTime } from '../text/reading-time';
import { postStore, type Post } from './post-store';

export type { Post };

/* Every live post, newest first. */
export async function getPublishedPosts(now: Date = new Date()): Promise<Post[]> {
  return postStore.listLive(now, { limit: 500 });
}

export async function getPost(slug: string): Promise<Post | null> {
  return postStore.getBySlug(slug);
}

export async function getPostsByTag(tag: string, now: Date = new Date()): Promise<Post[]> {
  const posts = await getPublishedPosts(now);
  return posts.filter((p) => p.tags.includes(tag));
}

/* Related posts ranked by shared tags, falling back to recency. */
export async function getRelatedPosts(post: Post, limit = 3, now: Date = new Date()): Promise<Post[]> {
  const posts = (await getPublishedPosts(now)).filter((p) => p.id !== post.id);
  if (post.tags.length === 0) return posts.slice(0, limit);

  const tags = new Set(post.tags);
  const scored = posts
    .map((p) => ({ post: p, score: p.tags.filter((t) => tags.has(t)).length }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  const related = scored.map((s) => s.post);
  if (related.length < limit) {
    const seen = new Set(related.map((p) => p.id));
    related.push(...posts.filter((p) => !seen.has(p.id)).slice(0, limit - related.length));
  }
  return related.slice(0, limit);
}

/* Previous (older) and next (newer) post, for footer navigation. */
export async function getAdjacentPosts(
  post: Post,
  now: Date = new Date(),
): Promise<{ prev: Post | null; next: Post | null }> {
  const posts = await getPublishedPosts(now);
  const i = posts.findIndex((p) => p.id === post.id);
  if (i === -1) return { prev: null, next: null };
  // listLive returns newest-first, so the next index is the older post.
  return { prev: posts[i + 1] ?? null, next: posts[i - 1] ?? null };
}

export const getReadingTime = coreReadingTime;

/* The date a visitor should see: when it went live. */
export function postDate(post: Post): Date {
  return post.publishedAt ?? post.createdAt;
}

export function postPath(post: Post): string {
  return `/blog/${post.slug}/`;
}

export function tagPath(tag: string): string {
  return `/blog/tag/${tag}/`;
}

export function formatPostDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'America/Los_Angeles',
  });
}

export function tagLabel(tag: string): string {
  const spaced = tag.replace(/-/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
