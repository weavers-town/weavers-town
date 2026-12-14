import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { satteri } from "@astrojs/markdown-satteri";
import pillarIconsPlugin from "./src/lib/pillar-icons-plugin.mjs";

// Old Hugo and pre-book URLs that are now redirect stubs. They stay out of the sitemap.
const redirectSources = new Set(Object.keys(JSON.parse(readFileSync("./src/data/legacy-redirects.json", "utf8"))));

export default defineConfig({
  site: "https://weavers.town",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [
    mdx(),
    sitemap({ filter: (page) => !redirectSources.has(new URL(page).pathname) }),
  ],
  markdown: { processor: satteri({ hastPlugins: [pillarIconsPlugin] }) },
  vite: { plugins: [tailwindcss()] },
});
