import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

export const collections = {
  pillar: defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/pillar' }),
  }),
  'topics-deep': defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/topics-deep' }),
  }),
  'articles-deep': defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/articles-deep' }),
  }),
};
