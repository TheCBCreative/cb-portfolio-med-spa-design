/* Team members and testimonials (Markdown collections). */
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

export const team = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/team' }),
  schema: z.object({
    name: z.string(),
    title: z.string(),
    photo: z.string(),
    /* CSS `object-position` for the team-grid crop, e.g. "center top". */
    photoPosition: z.string().default('center'),
    order: z.number().default(0),
  }),
});

export const testimonials = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/testimonials' }),
  schema: z.object({
    name: z.string(),
    order: z.number().default(0),
  }),
});
