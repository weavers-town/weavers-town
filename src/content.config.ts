import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";


const model = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/model" }),
  schema: z.object({ title: z.string(), description: z.string(), order: z.number() }),
});

const book = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/book" }),
  schema: z.object({ title: z.string(), chapter: z.number(), label: z.string(), summary: z.string() }),
});

const pages = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/pages" }),
  schema: z.object({ title: z.string(), description: z.string() }),
});

export const collections = { book, model, pages };
